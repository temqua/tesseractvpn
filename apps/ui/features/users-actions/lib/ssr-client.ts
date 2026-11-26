import ssrClient from '@/app/lib/api/ssr-client';
import { IUserActionDTO, IUsersActionsListParams } from '@/app/lib/api/users-actions/definitions';
import { ListResponse } from '@/app/lib/definitions.global';

export class UsersActionsSSRClient {
	async getAll(listParams: IUsersActionsListParams = {}): Promise<ListResponse<IUserActionDTO>> {
		const params = new URLSearchParams(listParams as Record<string, string>);
		return await ssrClient.get(`/api/v1/users-actions?${params}`);
	}
}
export const usersActionsSSRClient = new UsersActionsSSRClient();
