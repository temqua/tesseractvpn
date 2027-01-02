import client from '../../api-client';
import { RemnawavePeerConfigResult, RemnawavePeerInbound, RemnawavePeerView } from './remnawave-peers.types';

export class RemnawavePeersClient {
	async getInbounds(): Promise<RemnawavePeerInbound[]> {
		return (await client.get('/keys/remnawave/peers/inbounds')) as RemnawavePeerInbound[];
	}

	async list(): Promise<RemnawavePeerView[]> {
		const result = (await client.get('/keys/remnawave/peers')) as {
			data: RemnawavePeerView[];
		};
		return result.data;
	}

	async listByUser(userId: number): Promise<RemnawavePeerView[]> {
		return (await client.get(`/users/${userId}/remnawave-peers`)) as RemnawavePeerView[];
	}

	async create(dto: { userId?: number; peerEmail?: string; inboundTag: string; configName: string }) {
		const result = await client.post('/keys/remnawave/peers', {
			body: JSON.stringify(dto),
		});
		return result as RemnawavePeerConfigResult;
	}

	async getConfig(id: string): Promise<RemnawavePeerConfigResult> {
		return (await client.get(`/keys/remnawave/peers/${id}/config`)) as RemnawavePeerConfigResult;
	}

	async remove(id: string): Promise<RemnawavePeerView> {
		return (await client.delete(`/keys/remnawave/peers/${id}`)) as RemnawavePeerView;
	}
}
