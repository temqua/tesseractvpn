import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomBytes,
} from 'node:crypto';
import env from '../../env';
import { IRWConfigProfile, IRWNode } from '../remnawave/remnawave.types';
import { RemnawaveService } from '../remnawave/remnawave.service';
import { CreateRemnawavePeerDto } from './dto/create-remnawave-peer.dto';
import {
  RemnawavePeersRepository,
  RemnawavePeerWithUser,
} from './remnawave-peers.repository';
import {
  RemnawavePeerConfigResult,
  RemnawavePeerInbound,
  RemnawavePeerView,
} from './remnawave-peers.types';

interface WireGuardPeer {
  email?: string;
  publicKey: string;
  preSharedKey?: string;
  allowedIPs?: string[];
  [key: string]: unknown;
}

interface WireGuardSettings {
  secretKey?: string;
  address?: string | string[];
  peers?: WireGuardPeer[];
  mtu?: number;
  dns?: string | string[];
  [key: string]: unknown;
}

@Injectable()
export class RemnawavePeersService {
  constructor(
    private readonly repository: RemnawavePeersRepository,
    private readonly remnawave: RemnawaveService,
  ) {}

  async list(): Promise<RemnawavePeerView[]> {
    const peers = await this.repository.list();
    return peers.map((peer) => this.toView(peer));
  }

  async listByUser(userId: number): Promise<RemnawavePeerView[]> {
    const user = await this.repository.findUserById(userId);
    if (!user) throw new NotFoundException(`User ${userId} not found`);
    const peers = await this.repository.listByUser(userId);
    return peers.map((peer) => this.toView(peer));
  }

  async getInbounds(): Promise<RemnawavePeerInbound[]> {
    const profiles = await this.remnawave.getConfigProfiles();
    const result: RemnawavePeerInbound[] = [];
    for (const profile of profiles) {
      for (const raw of profile.config.inbounds ?? []) {
        if (String(raw.protocol ?? '').toLowerCase() !== 'wireguard') continue;
        const metadata = profile.inbounds.find((item) => item.tag === raw.tag);
        result.push({
          profileUuid: profile.uuid,
          profileName: profile.name,
          inboundUuid: metadata?.uuid ?? raw.tag,
          inboundTag: raw.tag,
          port: raw.port ?? metadata?.port ?? null,
          countries: [
            ...new Set(profile.nodes.map((node) => node.countryCode)),
          ],
        });
      }
    }
    return result;
  }

  async create(
    dto: CreateRemnawavePeerDto,
  ): Promise<RemnawavePeerConfigResult> {
    const user = await this.repository.findUserById(dto.userId);
    if (!user) throw new NotFoundException(`User ${dto.userId} not found`);
    const configName = this.validateConfigName(dto.configName);
    const peerEmail = this.peerEmail(user.username, user.id);

    return await this.repository.withInboundLock(dto.inboundUuid, async () => {
      const existing = await this.repository.findByUserAndInbound(
        user.id,
        dto.inboundUuid,
      );
      if (existing) {
        throw new ConflictException(`Peer for user ${user.id} already exists`);
      }
      const context = await this.loadInbound(dto.inboundUuid);
      if (context.peers.some((peer) => peer.email === peerEmail)) {
        throw new ConflictException(`Peer ${peerEmail} already exists`);
      }
      const node = await this.findNode(
        context.profile,
        context.inboundUuid,
        context.inboundTag,
      );
      const address = this.allocateAddress(context.settings, context.peers);
      const privateKey = this.generatePrivateKey();
      const publicKey = this.publicKeyFromPrivate(privateKey);
      const presharedKey = randomBytes(32).toString('base64');
      const peer: WireGuardPeer = {
        email: peerEmail,
        publicKey,
        preSharedKey: presharedKey,
        allowedIPs: [address],
      };

      const config = structuredClone(context.profile.config);
      const inbound = config.inbounds?.find(
        (item) => item.tag === context.inboundTag,
      );
      const settings = (inbound?.settings ?? {}) as WireGuardSettings;
      inbound!.settings = { ...settings, peers: [...context.peers, peer] };

      const record = await this.repository.create({
        userId: user.id,
        inboundUuid: context.inboundUuid,
        inboundTag: context.inboundTag,
        encryptedPrivateKey: this.encrypt(privateKey),
      });
      try {
        await this.remnawave.updateConfigProfile(context.profile.uuid, config);
      } catch (error) {
        await this.repository.delete(record.id);
        throw error;
      }

      return {
        peer: this.toView({ ...record, user }),
        filename: `${configName}.conf`,
        config: this.buildConfig({
          privateKey,
          peer,
          settings: context.settings,
          node,
          port: context.port,
        }),
      };
    });
  }

  async getConfig(id: string): Promise<RemnawavePeerConfigResult> {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundException(`Peer ${id} not found`);
    const context = await this.loadInbound(record.inboundUuid);
    const peerEmail = this.peerEmail(record.user.username, record.userId);
    const peer = context.peers.find((item) => item.email === peerEmail);
    if (!peer)
      throw new NotFoundException(`Peer ${peerEmail} not found in Remnawave`);
    const node = await this.findNode(
      context.profile,
      context.inboundUuid,
      context.inboundTag,
    );
    return {
      peer: this.toView(record),
      filename: `${peerEmail}.conf`,
      config: this.buildConfig({
        privateKey: this.decrypt(record.encryptedPrivateKey),
        peer,
        settings: context.settings,
        node,
        port: context.port,
      }),
    };
  }

  async remove(id: string): Promise<RemnawavePeerView> {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundException(`Peer ${id} not found`);
    const peerEmail = this.peerEmail(record.user.username, record.userId);

    await this.repository.withInboundLock(record.inboundUuid, async () => {
      try {
        const context = await this.loadInbound(record.inboundUuid);
        if (!context.peers.some((peer) => peer.email === peerEmail)) return;
        const config = structuredClone(context.profile.config);
        const inbound = config.inbounds?.find(
          (item) => item.tag === context.inboundTag,
        );
        const settings = (inbound?.settings ?? {}) as WireGuardSettings;
        inbound!.settings = {
          ...settings,
          peers: context.peers.filter((peer) => peer.email !== peerEmail),
        };
        await this.remnawave.updateConfigProfile(context.profile.uuid, config);
      } catch (error) {
        if (!(error instanceof NotFoundException)) throw error;
      }
    });

    await this.repository.delete(record.id);
    return this.toView(record);
  }

  private async loadInbound(inboundUuidOrTag: string) {
    const profiles = await this.remnawave.getConfigProfiles();
    const found = profiles.find(
      (profile) =>
        profile.inbounds.some(
          (inbound) =>
            inbound.uuid === inboundUuidOrTag ||
            inbound.tag === inboundUuidOrTag,
        ) ||
        profile.config.inbounds?.some((raw) => raw.tag === inboundUuidOrTag),
    );
    if (!found)
      throw new NotFoundException(`Inbound ${inboundUuidOrTag} not found`);
    const profile = await this.remnawave.getConfigProfile(found.uuid);
    const metadata = profile.inbounds.find(
      (item) => item.uuid === inboundUuidOrTag || item.tag === inboundUuidOrTag,
    );
    const tag = metadata?.tag ?? inboundUuidOrTag;
    const raw = profile.config.inbounds?.find((item) => item.tag === tag);
    if (!raw || String(raw.protocol ?? '').toLowerCase() !== 'wireguard') {
      throw new NotFoundException(
        `Inbound ${inboundUuidOrTag} is not wireguard`,
      );
    }
    const settings = (raw.settings ?? {}) as WireGuardSettings;
    return {
      profile,
      inboundUuid: metadata?.uuid ?? tag,
      inboundTag: tag,
      settings,
      peers: Array.isArray(settings.peers) ? settings.peers : [],
      port: raw.port ?? metadata?.port ?? null,
    };
  }

  private async findNode(
    profile: IRWConfigProfile,
    inboundUuid: string,
    inboundTag: string,
  ): Promise<IRWNode> {
    const nodes = await this.remnawave.getNodes();
    const profileNodes = nodes.filter(
      (item) => item.configProfile?.activeConfigProfileUuid === profile.uuid,
    );
    const node =
      profileNodes.find((item) =>
        item.configProfile?.activeInbounds?.some(
          (inbound) =>
            inbound.uuid === inboundUuid || inbound.tag === inboundTag,
        ),
      ) ?? profileNodes[0];
    if (!node) throw new NotFoundException('Node for this profile not found');
    return node;
  }

  private buildConfig(input: {
    privateKey: string;
    peer: WireGuardPeer;
    settings: WireGuardSettings;
    node: IRWNode;
    port: number | null;
  }): string {
    if (!input.settings.secretKey)
      throw new NotFoundException('Inbound has no secretKey');
    if (!input.port) throw new NotFoundException('Inbound has no port');
    const addresses = input.peer.allowedIPs ?? [];
    if (!addresses.length)
      throw new NotFoundException('Peer has no allowedIPs');
    const dns = Array.isArray(input.settings.dns)
      ? input.settings.dns.join(', ')
      : input.settings.dns || '1.1.1.1, 1.0.0.1';
    const endpoint = input.node.address.includes(':')
      ? `[${input.node.address}]:${input.port}`
      : `${input.node.address}:${input.port}`;
    const allowedIps = addresses.some((address) => address.includes(':'))
      ? '0.0.0.0/0, ::/0'
      : '0.0.0.0/0';

    return [
      '[Interface]',
      `PrivateKey = ${input.privateKey}`,
      `Address = ${addresses.join(', ')}`,
      `DNS = ${dns}`,
      `MTU = ${input.settings.mtu || 1420}`,
      '',
      '[Peer]',
      `PublicKey = ${this.publicKeyFromPrivate(input.settings.secretKey)}`,
      input.peer.preSharedKey
        ? `PresharedKey = ${input.peer.preSharedKey}`
        : '',
      `Endpoint = ${endpoint}`,
      `AllowedIPs = ${allowedIps}`,
      'PersistentKeepalive = 25',
      '',
    ].join('\n');
  }

  private allocateAddress(
    settings: WireGuardSettings,
    peers: WireGuardPeer[],
  ): string {
    const rawAddress = Array.isArray(settings.address)
      ? settings.address[0]
      : settings.address;
    const peerIps = peers.flatMap((peer) =>
      (peer.allowedIPs ?? []).map((ip) => ip.split('/')[0]),
    );
    const fallbackIp = peerIps.find((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip));
    const defaultSubnet = env.WG_DEFAULT_SUBNET.split('/');
    const sourceIp =
      rawAddress?.split('/')[0] ?? fallbackIp ?? defaultSubnet[0];
    const prefix = rawAddress
      ? Number(rawAddress.split('/')[1] ?? 24)
      : fallbackIp
        ? 24
        : Number(defaultSubnet[1] ?? 24);
    const source = this.ipv4ToNumber(sourceIp);
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const network = (source & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const used = new Set(peerIps);
    if (rawAddress) used.add(sourceIp);
    const first = rawAddress ? network + 1 : network + 2;
    for (let current = first; current < broadcast; current++) {
      const ip = this.numberToIpv4(current);
      if (!used.has(ip)) return `${ip}/32`;
    }
    throw new NotFoundException('No free addresses in inbound subnet');
  }

  private ipv4ToNumber(ip: string): number {
    return (
      ip.split('.').reduce((value, part) => (value << 8) + Number(part), 0) >>>
      0
    );
  }

  private numberToIpv4(value: number): string {
    return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.');
  }

  private generatePrivateKey(): string {
    const pair = generateKeyPairSync('x25519');
    const der = pair.privateKey.export({
      type: 'pkcs8',
      format: 'der',
    }) as Buffer;
    return der.subarray(der.length - 32).toString('base64');
  }

  private publicKeyFromPrivate(privateKey: string): string {
    const prefix = Buffer.from('302e020100300506032b656e04220420', 'hex');
    const key = createPrivateKey({
      key: Buffer.concat([prefix, Buffer.from(privateKey, 'base64')]),
      format: 'der',
      type: 'pkcs8',
    });
    const der = createPublicKey(key).export({
      type: 'spki',
      format: 'der',
    }) as Buffer;
    return der.subarray(der.length - 32).toString('base64');
  }

  private encrypt(value: string): string {
    const key = this.encryptionKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    return `${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${encrypted.toString('base64')}`;
  }

  private decrypt(value: string): string {
    const [iv, tag, encrypted] = value.split(':');
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey(),
      Buffer.from(iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  }

  private encryptionKey(): Buffer {
    const secret =
      env.REMNAWAVE_KEYS_ENCRYPTION_KEY || env.JWT_SECRET || env.API_TOKEN;
    if (!secret) throw new Error('Encryption key is not configured');
    return createHash('sha256').update(secret).digest();
  }

  private validateConfigName(name: string): string {
    const value = name.trim();
    if (!value || /[\\/]/.test(value)) {
      throw new BadRequestException('Invalid config name');
    }
    return value;
  }

  private peerEmail(username: string, id: number): string {
    return `${username}_${id}`;
  }

  private toView(
    peer:
      | {
          id: string;
          userId: number;
          user: {
            id: number;
            username: string;
            firstName: string | null;
            lastName: string | null;
            telegramId: string | null;
          };
          inboundUuid: string;
          inboundTag: string;
          createdAt: Date;
        }
      | RemnawavePeerWithUser,
  ): RemnawavePeerView {
    return {
      id: peer.id,
      userId: peer.userId,
      user: peer.user,
      peerEmail: this.peerEmail(peer.user.username, peer.userId),
      inboundUuid: peer.inboundUuid,
      inboundTag: peer.inboundTag,
      createdAt: peer.createdAt,
    };
  }
}
