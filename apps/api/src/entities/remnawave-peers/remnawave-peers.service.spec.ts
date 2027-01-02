/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/require-await */
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { RemnawaveService } from '../remnawave/remnawave.service';
import { RemnawavePeersRepository } from './remnawave-peers.repository';
import { RemnawavePeersService } from './remnawave-peers.service';

const secretKey = Buffer.alloc(32, 1).toString('base64');

function makeProfile(peers: unknown[] = []) {
  return {
    uuid: 'profile-1',
    name: 'Latvia',
    config: {
      inbounds: [
        {
          tag: 'WG_LV_IN',
          protocol: 'wireguard',
          port: 51820,
          settings: { secretKey, address: ['10.0.0.1/24'], peers },
        },
        {
          tag: 'VLESS',
          protocol: 'vless',
          port: 443,
          settings: { clients: [] },
        },
      ],
    },
    inbounds: [
      {
        uuid: 'inbound-1',
        profileUuid: 'profile-1',
        tag: 'WG_LV_IN',
        type: 'wireguard',
        port: 51820,
      },
    ],
    nodes: [{ uuid: 'node-1', name: 'LV', countryCode: 'LV' }],
  };
}

const nodes = [
  {
    uuid: 'node-1',
    name: 'LV',
    address: 'vpn.example.com',
    countryCode: 'LV',
    configProfile: {
      activeConfigProfileUuid: 'profile-1',
      activeInbounds: [{ uuid: 'inbound-1', tag: 'WG_LV_IN', port: 51820 }],
    },
  },
];

const user = {
  id: 1,
  username: 'ivan',
  firstName: null,
  lastName: null,
  telegramId: null,
};

describe('RemnawavePeersService', () => {
  let service: RemnawavePeersService;
  let repository: Record<string, jest.Mock>;
  let remnawave: Record<string, jest.Mock>;
  let profile: ReturnType<typeof makeProfile>;
  let createdRecord: Record<string, unknown> | null;

  beforeEach(async () => {
    profile = makeProfile();
    createdRecord = null;

    repository = {
      withProfileLock: jest.fn(async (_profileUuid, cb) => await cb({})),
      list: jest.fn(async () => []),
      listByUser: jest.fn(async () => []),
      findById: jest.fn(async () =>
        createdRecord
          ? { ...createdRecord, user: createdRecord.userId ? user : null }
          : null,
      ),
      findByInboundAndEmail: jest.fn(async () => null),
      findUserById: jest.fn(async () => user),
      create: jest.fn(async (data) => {
        createdRecord = {
          id: 'record-1',
          status: 'ACTIVE',
          createdAt: new Date(),
          ...data,
        };
        return createdRecord;
      }),
      update: jest.fn(async (_id, data) => ({ ...createdRecord, ...data })),
      delete: jest.fn(async () => undefined),
    };

    remnawave = {
      getConfigProfiles: jest.fn(async () => [profile]),
      getConfigProfile: jest.fn(async () => profile),
      getNodes: jest.fn(async () => nodes),
      updateConfigProfile: jest.fn(async (_uuid, config) => {
        profile.config = structuredClone(config);
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RemnawavePeersService,
        { provide: RemnawavePeersRepository, useValue: repository },
        { provide: RemnawaveService, useValue: remnawave },
      ],
    }).compile();

    service = module.get(RemnawavePeersService);
  });

  it('returns only wireguard inbounds', async () => {
    const inbounds = await service.getInbounds();
    expect(inbounds).toHaveLength(1);
    expect(inbounds[0]).toMatchObject({
      inboundTag: 'WG_LV_IN',
      port: 51820,
      countries: ['LV'],
    });
  });

  it('locks by profile uuid and creates a peer', async () => {
    const result = await service.create({
      userId: 1,
      inboundTag: 'WG_LV_IN',
      configName: 'iphone',
    });

    expect(repository.withProfileLock).toHaveBeenCalledWith(
      'profile-1',
      expect.any(Function),
    );
    expect(result.filename).toBe('iphone.conf');
    expect(result.config).toContain('[Interface]');
    expect(result.config).toContain('Endpoint = vpn.example.com:51820');
    expect(remnawave.updateConfigProfile).toHaveBeenCalled();
  });

  it('finds the peer by public key even if its email changed', async () => {
    await service.create({
      userId: 1,
      inboundTag: 'WG_LV_IN',
      configName: 'iphone',
    });
    (
      profile.config.inbounds[0].settings.peers as Record<string, unknown>[]
    )[0].email = 'other';

    const result = await service.getConfig('record-1');
    expect(result.filename).toBe('iphone.conf');
    expect(result.config).toContain('PrivateKey = ');
  });

  it('does not return a peer with the same email but another key', async () => {
    await service.create({
      userId: 1,
      inboundTag: 'WG_LV_IN',
      configName: 'iphone',
    });
    (
      profile.config.inbounds[0].settings.peers as Record<string, unknown>[]
    )[0].publicKey = 'other';

    await expect(service.getConfig('record-1')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('keeps the record when the patch fails but was applied (timeout)', async () => {
    remnawave.updateConfigProfile.mockImplementation(async (_uuid, config) => {
      profile.config = structuredClone(config);
      throw new Error('timeout');
    });

    await expect(
      service.create({
        userId: 1,
        inboundTag: 'WG_LV_IN',
        configName: 'iphone',
      }),
    ).resolves.toBeDefined();
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('allocates a fallback address when inbound has no subnet', async () => {
    profile.config.inbounds[0].settings.address = undefined;

    await service.create({
      userId: 1,
      inboundTag: 'WG_LV_IN',
      configName: 'fallback',
    });

    const updated = remnawave.updateConfigProfile.mock.calls[0][1];
    expect(updated.inbounds[0].settings.peers[0].allowedIPs[0]).toBe(
      '10.7.0.2/32',
    );
  });

  it('creates a server-to-server peer without a user', async () => {
    const result = await service.create({
      peerEmail: 'server.example.com',
      inboundTag: 'WG_LV_IN',
      configName: 'srv',
    });

    expect(result.peer.userId).toBeNull();
    expect(result.peer.user).toBeNull();
    expect(result.peer.peerEmail).toBe('server.example.com');
    expect(result.config).toContain('Endpoint = vpn.example.com:51820');
  });

  it('rejects an invalid config name', async () => {
    await expect(
      service.create({
        userId: 1,
        inboundTag: 'WG_LV_IN',
        configName: 'bad/name',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('removes a peer and its record once', async () => {
    await service.create({
      userId: 1,
      inboundTag: 'WG_LV_IN',
      configName: 'iphone',
    });

    await service.remove('record-1');
    expect(profile.config.inbounds[0].settings.peers).toHaveLength(0);
    expect(repository.delete).toHaveBeenCalledWith(
      'record-1',
      expect.anything(),
    );

    createdRecord = null;
    await expect(service.remove('record-1')).rejects.toThrow(NotFoundException);
  });

  it('removes the record when the inbound no longer exists', async () => {
    await service.create({
      userId: 1,
      inboundTag: 'WG_LV_IN',
      configName: 'iphone',
    });
    remnawave.getConfigProfiles.mockResolvedValue([]);

    await service.remove('record-1');
    expect(repository.delete).toHaveBeenCalledWith('record-1');
  });

  it('rejects when the patch was not applied', async () => {
    remnawave.updateConfigProfile.mockRejectedValue(new Error('boom'));
    remnawave.getConfigProfile.mockResolvedValue(makeProfile());

    await expect(
      service.create({
        userId: 1,
        inboundTag: 'WG_LV_IN',
        configName: 'iphone',
      }),
    ).rejects.toThrow('boom');
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
