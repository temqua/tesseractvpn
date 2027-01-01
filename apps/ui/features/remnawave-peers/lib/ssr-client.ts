import { RemnawavePeerInbound, RemnawavePeerView } from '@/app/lib/api/remnawave-peers/definitions';
import ssrClient from '@/app/lib/api/ssr-client';
import { IListParams, ListResponse } from '@/app/lib/definitions.global';

export class RemnawavePeersSSRClient {
	async getInbounds(): Promise<RemnawavePeerInbound[]> {
		return await ssrClient.get('/api/v1/keys/remnawave/peers/inbounds');
	}

	async getPeers(listParams?: IListParams): Promise<ListResponse<RemnawavePeerView>> {
		const params = new URLSearchParams(listParams as Record<string, string>);
		return await ssrClient.get(`/api/v1/keys/remnawave/peers?${params}`);
	}
}
export const remnawavePeersSSRClient = new RemnawavePeersSSRClient();
