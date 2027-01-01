import { addDays } from 'date-fns';

import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import client from '../../client';
import env from '../../env';
import { isJSONErrorResponse } from '../../utils';
import {
  IRWAuthResponse,
  IRWClientErrorResponse,
  IRWConfigProfile,
  IRWCreateUserResponse,
  IRWNewUserDTO,
  IRWNode,
  IRWServerErrorResponse,
  IRWUpdateUserDTO,
} from './remnawave.types';

@Injectable()
export class RemnawaveService {
  private apiRoot = env.RW_API_ROOT;
  private logger = new Logger('RemnawaveService');
  async auth(): Promise<string> {
    const body = JSON.stringify({
      username: env.RW_USERNAME,
      password: env.RW_PW,
    });
    const response = await fetch(`${this.apiRoot}/api/auth/login`, {
      method: 'POST',
      body,
    });
    if (!response.ok && isJSONErrorResponse(response)) {
      const responseBody = <IRWServerErrorResponse | IRWClientErrorResponse>(
        await response.json()
      );
      throw new Error(responseBody.message);
    }
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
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
    const response = await client.post(`${this.apiRoot}/api/users`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
      body: JSON.stringify(newUser),
    });
    if (!response.ok && isJSONErrorResponse(response)) {
      const responseBody = <IRWServerErrorResponse | IRWClientErrorResponse>(
        await response.json()
      );
      this.logger.error(responseBody.message);
      throw new InternalServerErrorException(
        `Error while requesting remnawave: ${responseBody.message}`,
      );
    }
    if (!response.ok) {
      this.logger.error(`${response.status} ${response.statusText}`);
      throw new InternalServerErrorException(
        `Error while requesting remnawave: ${response.status} ${response.statusText}`,
      );
    }
    const result = (await response.json()) as IRWCreateUserResponse;

    return result;
  }

  async updateUser(params: IRWUpdateUserDTO) {
    const response = await client.patch(`${this.apiRoot}/api/users`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
      body: JSON.stringify(params),
    });
    if (!response.ok && isJSONErrorResponse(response)) {
      const responseBody = <IRWServerErrorResponse | IRWClientErrorResponse>(
        await response.json()
      );
      this.logger.error(responseBody.message);
      throw new InternalServerErrorException(
        `Error while requesting remnawave: ${responseBody.message}`,
      );
    }
    if (!response.ok) {
      this.logger.error(`${response.status} ${response.statusText}`);
      throw new InternalServerErrorException(
        `Error while requesting remnawave: ${response.status} ${response.statusText}`,
      );
    }
    const result = (await response.json()) as IRWCreateUserResponse;

    return result;
  }

  async deleteUser(id: number) {
    const response = await client.delete(`${this.apiRoot}/api/users/${id}`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
    });
    return response.status === 204;
  }

  async getConfigProfiles(): Promise<IRWConfigProfile[]> {
    const response = await this.request(`${this.apiRoot}/api/config-profiles`);
    const body = (await response.json()) as {
      response: { configProfiles: IRWConfigProfile[] };
    };
    return body.response.configProfiles;
  }

  async getConfigProfile(uuid: string): Promise<IRWConfigProfile> {
    const response = await this.request(
      `${this.apiRoot}/api/config-profiles/${uuid}`,
    );
    const body = (await response.json()) as {
      response: IRWConfigProfile;
    };
    return body.response;
  }

  async getNodes(): Promise<IRWNode[]> {
    const response = await this.request(`${this.apiRoot}/api/nodes`);
    const body = (await response.json()) as { response: IRWNode[] };
    return body.response;
  }

  async updateConfigProfile(
    uuid: string,
    config: IRWConfigProfile['config'],
  ): Promise<void> {
    await this.request(`${this.apiRoot}/api/config-profiles`, {
      method: 'PATCH',
      body: JSON.stringify({ uuid, config }),
    });
  }

  private async request(url: string, init?: RequestInit) {
    const response = await fetch(url, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(20_000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.RW_TOKEN}`,
        ...(init?.headers ?? {}),
      },
    });
    if (!response.ok) {
      let message = `${response.status} ${response.statusText}`;
      try {
        const body = (await response.json()) as { message?: string };
        if (body.message) message = body.message;
      } catch {
        // ignore non-json body
      }
      throw new InternalServerErrorException(
        `Error while requesting remnawave: ${message}`,
      );
    }
    return response;
  }
}
