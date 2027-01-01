import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { x25519 } from '@noble/curves/ed25519';
import { Prisma } from '@prisma/client';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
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

interface InboundContext {
  profile: IRWConfigProfile;
  profileUuid: string;
  inboundUuid: string;
  inboundTag: string;
  settings: WireGuardSettings;
  peers: WireGuardPeer[];
  port: number | null;
}

interface ResolvedInbound {
  profileUuid: string;
  inboundUuid: string;
  inboundTag: string;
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
    const resolved = await this.resolveInbound(dto.inboundUuid);
    const peerEmail = `${user.username}_${user.id}`;
    const privateKey = this.generatePrivateKey();
    const publicKey = this.publicKeyFromPrivate(privateKey);
    const encryptedPrivateKey = this.encrypt(privateKey);

    let recordId = '';
    try {
      recordId = await this.repository.withProfileLock(
        resolved.profileUuid,
        async (tx) => {
          const existing = await this.repository.findByUserAndInbound(
            user.id,
            resolved.inboundUuid,
            tx,
          );
          if (existing) {
            throw new ConflictException(
              `Peer for user ${user.id} already exists`,
            );
          }

          const context = await this.loadInbound(
            resolved.profileUuid,
            resolved.inboundUuid,
          );
          if (context.peers.some((peer) => peer.publicKey === publicKey)) {
            throw new ConflictException(`Peer ${peerEmail} already exists`);
          }
          const address = this.allocateAddress(context.settings, context.peers);
          const presharedKey = randomBytes(32).toString('base64');
          const peer: WireGuardPeer = {
            email: peerEmail,
            publicKey,
            preSharedKey: presharedKey,
            allowedIPs: [address],
          };

          const config = this.withPeer(
            context.profile.config,
            context.inboundTag,
            peer,
          );

          const record = await this.repository.create(
            {
              userId: user.id,
              inboundUuid: context.inboundUuid,
              inboundTag: context.inboundTag,
              peerEmail,
              publicKey,
              configName,
              encryptedPrivateKey,
            },
            tx,
          );

          try {
            await this.remnawave.updateConfigProfile(
              context.profile.uuid,
              config,
            );
          } catch (error) {
            // The patch may have been applied before the request timed out.
            let verified: WireGuardPeer | undefined;
            try {
              verified = await this.findPeerByPublicKey(
                resolved.profileUuid,
                publicKey,
              );
            } catch {
              // Cannot re-read: keep the record so the peer can still be removed.
              return record.id;
            }
            if (verified) return record.id;
            throw error;
          }

          let verified: WireGuardPeer | undefined;
          try {
            verified = await this.findPeerByPublicKey(
              resolved.profileUuid,
              publicKey,
            );
          } catch {
            // Verification failed, but the record lets us clean up later.
            return record.id;
          }
          if (!verified) {
            throw new InternalServerErrorException(
              'Peer was not applied to the config profile',
            );
          }

          return record.id;
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Peer already exists');
      }
      throw error;
    }

    return await this.getConfig(recordId);
  }

  async getConfig(id: string): Promise<RemnawavePeerConfigResult> {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundException(`Peer ${id} not found`);
    const resolved = await this.resolveInbound(record.inboundUuid);
    const context = await this.loadInbound(
      resolved.profileUuid,
      resolved.inboundUuid,
    );
    const publicKey =
      record.publicKey ??
      this.publicKeyFromPrivate(
        this.decryptPrivateKey(record.encryptedPrivateKey),
      );
    const peer = context.peers.find((item) => item.publicKey === publicKey);
    if (!peer) {
      throw new NotFoundException(
        `Peer ${record.peerEmail} not found in Remnawave`,
      );
    }
    const node = await this.findNode(context.profile, context.inboundTag);
    if (!record.publicKey) {
      await this.repository.update(record.id, { publicKey });
    }

    return {
      peer: this.toView({ ...record, peerEmail: record.peerEmail, publicKey }),
      filename: `${record.configName}.conf`,
      config: this.buildConfig({
        privateKey: this.decryptPrivateKey(record.encryptedPrivateKey),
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
    const resolved = await this.resolveInbound(record.inboundUuid).catch(
      (error) => {
        if (error instanceof NotFoundException) return null;
        throw error;
      },
    );

    if (!resolved) {
      await this.repository.delete(record.id);
      return this.toView({
        ...record,
        peerEmail: record.peerEmail,
        publicKey: record.publicKey,
      });
    }

    await this.repository.withProfileLock(resolved.profileUuid, async (tx) => {
      const context = await this.loadInbound(
        resolved.profileUuid,
        resolved.inboundUuid,
      ).catch((error) => {
        if (error instanceof NotFoundException) return null;
        throw error;
      });

      if (context) {
        const matched = record.publicKey
          ? context.peers.find((item) => item.publicKey === record.publicKey)
          : context.peers.find((item) => item.email === record.peerEmail);
        if (matched) {
          const peers = context.peers.filter((item) => item !== matched);
          const config = this.withPeers(
            context.profile.config,
            context.inboundTag,
            peers,
          );
          await this.remnawave.updateConfigProfile(
            context.profile.uuid,
            config,
          );
        }
      }

      await this.repository.delete(record.id, tx).catch((error) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2025'
        ) {
          return;
        }
        throw error;
      });
    });

    return this.toView({
      ...record,
      peerEmail: record.peerEmail,
      publicKey: record.publicKey,
    });
  }

  private async resolveInbound(
    inboundUuidOrTag: string,
  ): Promise<ResolvedInbound> {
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
    const metadata = found.inbounds.find(
      (item) => item.uuid === inboundUuidOrTag || item.tag === inboundUuidOrTag,
    );
    const tag = metadata?.tag ?? inboundUuidOrTag;
    return {
      profileUuid: found.uuid,
      inboundUuid: metadata?.uuid ?? tag,
      inboundTag: tag,
    };
  }

  private async loadInbound(
    profileUuid: string,
    inboundUuid: string,
  ): Promise<InboundContext> {
    const profile = await this.remnawave.getConfigProfile(profileUuid);
    const metadata = profile.inbounds.find(
      (item) => item.uuid === inboundUuid || item.tag === inboundUuid,
    );
    const tag = metadata?.tag ?? inboundUuid;
    const raw = profile.config.inbounds?.find((item) => item.tag === tag);
    if (!raw || String(raw.protocol ?? '').toLowerCase() !== 'wireguard') {
      throw new NotFoundException(`Inbound ${inboundUuid} is not wireguard`);
    }
    const settings = (raw.settings ?? {}) as WireGuardSettings;
    return {
      profile,
      profileUuid,
      inboundUuid: metadata?.uuid ?? tag,
      inboundTag: tag,
      settings,
      peers: Array.isArray(settings.peers) ? settings.peers : [],
      port: raw.port ?? metadata?.port ?? null,
    };
  }

  private async findPeerByPublicKey(
    profileUuid: string,
    publicKey: string,
  ): Promise<WireGuardPeer | undefined> {
    const profile = await this.remnawave.getConfigProfile(profileUuid);
    const inbound = profile.config.inbounds?.find((item) =>
      (item.settings as WireGuardSettings | undefined)?.peers?.some(
        (peer) => peer.publicKey === publicKey,
      ),
    );
    return (inbound?.settings as WireGuardSettings | undefined)?.peers?.find(
      (peer) => peer.publicKey === publicKey,
    );
  }

  private withPeer(
    config: IRWConfigProfile['config'],
    inboundTag: string,
    peer: WireGuardPeer,
  ): IRWConfigProfile['config'] {
    const next = structuredClone(config);
    const inbound = next.inbounds?.find((item) => item.tag === inboundTag);
    if (!inbound)
      throw new NotFoundException(`Inbound ${inboundTag} not found`);
    const settings = (inbound.settings ?? {}) as WireGuardSettings;
    inbound.settings = {
      ...settings,
      peers: [...(Array.isArray(settings.peers) ? settings.peers : []), peer],
    };
    return next;
  }

  private withPeers(
    config: IRWConfigProfile['config'],
    inboundTag: string,
    peers: WireGuardPeer[],
  ): IRWConfigProfile['config'] {
    const next = structuredClone(config);
    const inbound = next.inbounds?.find((item) => item.tag === inboundTag);
    if (!inbound)
      throw new NotFoundException(`Inbound ${inboundTag} not found`);
    const settings = (inbound.settings ?? {}) as WireGuardSettings;
    inbound.settings = { ...settings, peers };
    return next;
  }

  private async findNode(
    profile: IRWConfigProfile,
    inboundTag: string,
  ): Promise<IRWNode> {
    const nodes = await this.remnawave.getNodes();
    const profileNodes = nodes.filter(
      (item) =>
        item.configProfile?.activeConfigProfileUuid === profile.uuid &&
        Boolean(item.address),
    );
    const node =
      profileNodes.find((item) =>
        item.configProfile?.activeInbounds?.some(
          (inbound) => inbound.tag === inboundTag,
        ),
      ) ?? profileNodes[0];
    if (!node) {
      throw new NotFoundException(`No node for profile ${profile.uuid}`);
    }
    return node;
  }

  private buildConfig(input: {
    privateKey: string;
    peer: WireGuardPeer;
    settings: WireGuardSettings;
    node: IRWNode;
    port: number | null;
  }): string {
    if (!input.settings.secretKey) {
      throw new InternalServerErrorException('Inbound has no secretKey');
    }
    if (!input.port) {
      throw new InternalServerErrorException('Inbound has no port');
    }
    const addresses = input.peer.allowedIPs ?? [];
    if (!addresses.length) {
      throw new InternalServerErrorException('Peer has no allowedIPs');
    }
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
    const peerIps = peers.flatMap((peer) =>
      (peer.allowedIPs ?? []).map((ip) => ip.split('/')[0]),
    );
    const addressList = Array.isArray(settings.address)
      ? settings.address
      : settings.address
        ? [settings.address]
        : [];
    const ipv4Cidr =
      addressList.find((cidr) => /^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(cidr)) ??
      peerIps.find((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip));

    const defaultSubnet = env.WG_DEFAULT_SUBNET.split('/');
    const source = ipv4Cidr?.split('/')[0] ?? defaultSubnet[0];
    const prefix = ipv4Cidr?.includes('/')
      ? Number(ipv4Cidr.split('/')[1])
      : Number(defaultSubnet[1] ?? 24);
    if (prefix < 8 || prefix > 30) {
      throw new InternalServerErrorException(
        `Invalid address prefix ${prefix}`,
      );
    }
    const ip = this.ipv4ToNumber(source);
    const mask = (0xffffffff << (32 - prefix)) >>> 0;
    const network = (ip & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const used = new Set(peerIps);
    if (ipv4Cidr?.includes('/')) used.add(source);
    const first = ipv4Cidr?.includes('/') ? network + 1 : network + 2;
    for (let current = first; current < broadcast; current++) {
      const candidate = this.numberToIpv4(current);
      if (!used.has(candidate)) return `${candidate}/32`;
    }
    throw new InternalServerErrorException(
      'No free addresses in inbound subnet',
    );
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
    return randomBytes(32).toString('base64');
  }

  private publicKeyFromPrivate(privateKey: string): string {
    const bytes = Buffer.from(privateKey, 'base64');
    if (bytes.length !== 32) {
      throw new BadRequestException('Private key must be 32 bytes long');
    }
    return Buffer.from(x25519.getPublicKey(bytes)).toString('base64');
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

  private decryptPrivateKey(encrypted: string): string {
    try {
      return this.decrypt(encrypted);
    } catch {
      throw new InternalServerErrorException(
        'Unable to decrypt private key. Check REMNAWAVE_KEYS_ENCRYPTION_KEY',
      );
    }
  }

  private encryptionKey(): Buffer {
    const secret = env.REMNAWAVE_KEYS_ENCRYPTION_KEY;
    if (!secret) {
      throw new InternalServerErrorException(
        'REMNAWAVE_KEYS_ENCRYPTION_KEY is not configured',
      );
    }
    return createHash('sha256').update(secret).digest();
  }

  private validateConfigName(name: string): string {
    const value = name.trim();
    const hasControl = [...value].some((char) => char.charCodeAt(0) < 32);
    if (!value || value.length > 64 || hasControl || /[\\/"'`]/.test(value)) {
      throw new BadRequestException('Invalid config name');
    }
    return value;
  }

  private toView(
    peer: RemnawavePeerWithUser & {
      peerEmail: string;
      publicKey: string | null;
    },
  ): RemnawavePeerView {
    return {
      id: peer.id,
      userId: peer.userId,
      user: peer.user,
      peerEmail: peer.peerEmail,
      inboundUuid: peer.inboundUuid,
      inboundTag: peer.inboundTag,
      status: peer.status,
      createdAt: peer.createdAt,
    };
  }
}
