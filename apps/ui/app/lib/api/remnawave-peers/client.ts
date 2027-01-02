import { IListParams, ListResponse } from '../../definitions.global';
import apiClient from '../api-client';
import { RemnawavePeerConfigResult, RemnawavePeerInbound, RemnawavePeerView } from './definitions';

export interface CreateRemnawavePeerDto {
	userId?: number;
	peerEmail?: string;
	inboundTag: string;
	configName: string;
}

export class RemnawavePeersClient {
	async getInbounds(): Promise<RemnawavePeerInbound[]> {
		return await apiClient.get('/api/v1/keys/remnawave/peers/inbounds');
	}

	async list(listParams?: IListParams): Promise<ListResponse<RemnawavePeerView>> {
		const params = new URLSearchParams(listParams as Record<string, string>);
		return await apiClient.get(`/api/v1/keys/remnawave/peers?${params}`);
	}

	async create(dto: CreateRemnawavePeerDto): Promise<RemnawavePeerConfigResult> {
		const response = await apiClient.post('/api/v1/keys/remnawave/peers', {
			body: JSON.stringify(dto),
		});
		return (await response.json()) as RemnawavePeerConfigResult;
	}

	async getConfig(id: string): Promise<RemnawavePeerConfigResult> {
		return await apiClient.get(`/api/v1/keys/remnawave/peers/${id}/config`);
	}

	async remove(id: string): Promise<RemnawavePeerView> {
		return await apiClient.delete(`/api/v1/keys/remnawave/peers/${id}`);
	}
}

export const remnawavePeersClient = new RemnawavePeersClient();
