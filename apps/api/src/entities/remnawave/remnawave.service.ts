import { addDays } from 'date-fns';

import { Injectable } from '@nestjs/common';
import env from '../../env';
import { RemnawaveClient } from './remnawave.client';
import {
  IRWAuthResponse,
  IRWConfigProfile,
  IRWCreateUserResponse,
  IRWNewUserDTO,
  IRWNode,
  IRWUpdateUserDTO,
} from './remnawave.types';

@Injectable()
export class RemnawaveService {
  private readonly client = new RemnawaveClient();

  async auth(): Promise<string> {
    const response = await this.client.post(
      '/api/auth/login',
      {
        username: env.RW_USERNAME,
        password: env.RW_PW,
      },
      { withAuth: false },
    );
    const responseBody = (await response.json()) as IRWAuthResponse;
    return responseBody?.response.accessToken;
  }

  async createUser(
    username: string,
    expiresAt: Date | null | undefined,
    isNew = false,
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days3After = addDays(today, 3);
    const expire =
      isNew || !expiresAt
        ? days3After.toISOString()
        : addDays(expiresAt, 1).toISOString();
    const newUser: IRWNewUserDTO = {
      username,
      expireAt: expire,
    };
    const response = await this.client.post('/api/users', newUser);
    return (await response.json()) as IRWCreateUserResponse;
  }

  async updateUser(params: IRWUpdateUserDTO) {
    const response = await this.client.patch('/api/users', params);
    return (await response.json()) as IRWCreateUserResponse;
  }

  async deleteUser(id: number) {
    const response = await this.client.delete(`/api/users/${id}`);
    return response.status === 204;
  }

  async getConfigProfiles(): Promise<IRWConfigProfile[]> {
    const response = await this.client.get('/api/config-profiles', {
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await response.json()) as {
      response: { configProfiles: IRWConfigProfile[] };
    };
    return body.response.configProfiles;
  }

  async getConfigProfile(uuid: string): Promise<IRWConfigProfile> {
    const response = await this.client.get(`/api/config-profiles/${uuid}`, {
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await response.json()) as {
      response: IRWConfigProfile;
    };
    return body.response;
  }

  async getNodes(): Promise<IRWNode[]> {
    const response = await this.client.get('/api/nodes', {
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await response.json()) as { response: IRWNode[] };
    return body.response;
  }

  async updateConfigProfile(
    uuid: string,
    config: IRWConfigProfile['config'],
  ): Promise<void> {
    await this.client.patch(
      '/api/config-profiles',
      { uuid, config },
      { signal: AbortSignal.timeout(20_000) },
    );
  }
}
