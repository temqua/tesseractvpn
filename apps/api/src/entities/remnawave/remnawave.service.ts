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
    const response = await client.post(`${this.apiRoot}/api/auth/login`, {
      body: JSON.stringify({
        username: env.RW_USERNAME,
        password: env.RW_PW,
      }),
    });
    await this.handleError(response);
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
    await this.handleError(response);
    return (await response.json()) as IRWCreateUserResponse;
  }

  async updateUser(params: IRWUpdateUserDTO) {
    const response = await client.patch(`${this.apiRoot}/api/users`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
      body: JSON.stringify(params),
    });
    await this.handleError(response);
    return (await response.json()) as IRWCreateUserResponse;
  }

  async deleteUser(id: number) {
    const response = await client.delete(`${this.apiRoot}/api/users/${id}`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
    });
    await this.handleError(response);
    return response.status === 204;
  }

  async getConfigProfiles(): Promise<IRWConfigProfile[]> {
    const response = await client.get(`${this.apiRoot}/api/config-profiles`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
      signal: AbortSignal.timeout(20_000),
    });
    await this.handleError(response);
    const body = (await response.json()) as {
      response: { configProfiles: IRWConfigProfile[] };
    };
    return body.response.configProfiles;
  }

  async getConfigProfile(uuid: string): Promise<IRWConfigProfile> {
    const response = await client.get(
      `${this.apiRoot}/api/config-profiles/${uuid}`,
      {
        headers: {
          Authorization: `Bearer ${env.RW_TOKEN}`,
        },
        signal: AbortSignal.timeout(20_000),
      },
    );
    await this.handleError(response);
    const body = (await response.json()) as {
      response: IRWConfigProfile;
    };
    return body.response;
  }

  async getNodes(): Promise<IRWNode[]> {
    const response = await client.get(`${this.apiRoot}/api/nodes`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
      signal: AbortSignal.timeout(20_000),
    });
    await this.handleError(response);
    const body = (await response.json()) as { response: IRWNode[] };
    return body.response;
  }

  async updateConfigProfile(
    uuid: string,
    config: IRWConfigProfile['config'],
  ): Promise<void> {
    const response = await client.patch(`${this.apiRoot}/api/config-profiles`, {
      headers: {
        Authorization: `Bearer ${env.RW_TOKEN}`,
      },
      body: JSON.stringify({ uuid, config }),
      signal: AbortSignal.timeout(20_000),
    });
    await this.handleError(response);
  }

  private async handleError(response: Response) {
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
  }
}
