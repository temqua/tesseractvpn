/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from '@nestjs/testing';
import env from '../../env';
import { RemnawaveClient } from './remnawave.client';
import { RemnawaveService } from './remnawave.service';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('RemnawaveService', () => {
  let service: RemnawaveService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RemnawaveService],
    }).compile();

    service = module.get<RemnawaveService>(RemnawaveService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('auth sends credentials without token and returns access token', async () => {
    const post = jest
      .spyOn(RemnawaveClient.prototype, 'post')
      .mockResolvedValue(
        jsonResponse({ response: { accessToken: 'token-1' } }),
      );

    const token = await service.auth();

    expect(token).toBe('token-1');
    expect(post).toHaveBeenCalledWith(
      '/api/auth/login',
      { username: env.RW_USERNAME, password: env.RW_PW },
      { withAuth: false },
    );
  });

  it('createUser posts username and expiry', async () => {
    const post = jest
      .spyOn(RemnawaveClient.prototype, 'post')
      .mockResolvedValue(jsonResponse({ response: { id: 1 } }));

    const result = await service.createUser('ivan', null, true);

    expect(result).toEqual({ response: { id: 1 } });
    expect(post).toHaveBeenCalledWith(
      '/api/users',
      expect.objectContaining({
        username: 'ivan',
        expireAt: expect.any(String),
      }),
    );
  });

  it('updateUser patches user data', async () => {
    const patch = jest
      .spyOn(RemnawaveClient.prototype, 'patch')
      .mockResolvedValue(jsonResponse({ response: { id: 1 } }));
    const params = { id: 1, username: 'ivan' };

    const result = await service.updateUser(params);

    expect(result).toEqual({ response: { id: 1 } });
    expect(patch).toHaveBeenCalledWith('/api/users', params);
  });

  it('deleteUser returns true only for 204', async () => {
    const deleteMethod = jest
      .spyOn(RemnawaveClient.prototype, 'delete')
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    await expect(service.deleteUser(1)).resolves.toBe(true);
    await expect(service.deleteUser(1)).resolves.toBe(false);
    expect(deleteMethod).toHaveBeenCalledWith('/api/users/1');
  });

  it('getConfigProfiles returns profiles list', async () => {
    const profiles = [{ uuid: 'profile-1', name: 'Latvia' }];
    const get = jest
      .spyOn(RemnawaveClient.prototype, 'get')
      .mockResolvedValue(
        jsonResponse({ response: { configProfiles: profiles } }),
      );

    const result = await service.getConfigProfiles();

    expect(result).toEqual(profiles);
    expect(get).toHaveBeenCalledWith(
      '/api/config-profiles',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('getConfigProfile returns profile by uuid', async () => {
    const profile = { uuid: 'profile-1', name: 'Latvia' };
    const get = jest
      .spyOn(RemnawaveClient.prototype, 'get')
      .mockResolvedValue(jsonResponse({ response: profile }));

    const result = await service.getConfigProfile('profile-1');

    expect(result).toEqual(profile);
    expect(get).toHaveBeenCalledWith(
      '/api/config-profiles/profile-1',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('getNodes returns nodes list', async () => {
    const nodes = [{ uuid: 'node-1', name: 'LV', address: 'vpn.example.com' }];
    const get = jest
      .spyOn(RemnawaveClient.prototype, 'get')
      .mockResolvedValue(jsonResponse({ response: nodes }));

    const result = await service.getNodes();

    expect(result).toEqual(nodes);
    expect(get).toHaveBeenCalledWith(
      '/api/nodes',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('updateConfigProfile patches profile config', async () => {
    const patch = jest
      .spyOn(RemnawaveClient.prototype, 'patch')
      .mockResolvedValue(new Response(null, { status: 204 }));
    const config = { inbounds: [] };

    await service.updateConfigProfile('profile-1', config);

    expect(patch).toHaveBeenCalledWith(
      '/api/config-profiles',
      { uuid: 'profile-1', config },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });
});
