import { InternalServerErrorException, Logger } from '@nestjs/common';
import env from '../../env';
import { isJSONErrorResponse } from '../../utils';
import {
  IRWClientErrorResponse,
  IRWServerErrorResponse,
} from './remnawave.types';

interface RemnawaveRequestOptions {
  withAuth?: boolean;
  signal?: AbortSignal;
}

export class RemnawaveClient {
  private apiRoot = env.RW_API_ROOT;
  private logger = new Logger('RemnawaveClient');

  async get(
    path: string,
    options?: RemnawaveRequestOptions,
  ): Promise<Response> {
    return await this.request('GET', path, undefined, options);
  }

  async post(
    path: string,
    body?: unknown,
    options?: RemnawaveRequestOptions,
  ): Promise<Response> {
    return await this.request('POST', path, body, options);
  }

  async patch(
    path: string,
    body?: unknown,
    options?: RemnawaveRequestOptions,
  ): Promise<Response> {
    return await this.request('PATCH', path, body, options);
  }

  async delete(
    path: string,
    options?: RemnawaveRequestOptions,
  ): Promise<Response> {
    return await this.request('DELETE', path, undefined, options);
  }

  private async request(
    method: string,
    path: string,
    body?: unknown,
    options?: RemnawaveRequestOptions,
  ): Promise<Response> {
    const response = await fetch(`${this.apiRoot}${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options?.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.withAuth === false
          ? {}
          : { Authorization: `Bearer ${env.RW_TOKEN}` }),
      },
    });
    if (!response.ok) {
      return await this.handleError(response);
    }
    return response;
  }

  private async handleError(response: Response): Promise<never> {
    if (!response.ok && isJSONErrorResponse(response)) {
      const responseBody = <IRWServerErrorResponse | IRWClientErrorResponse>(
        await response.json()
      );
      this.logger.error(responseBody.message);
      throw new InternalServerErrorException(
        `Error while requesting remnawave: ${responseBody.message}`,
      );
    }
    this.logger.error(`${response.status} ${response.statusText}`);
    throw new InternalServerErrorException(
      `Error while requesting remnawave: ${response.status} ${response.statusText}`,
    );
  }
}
