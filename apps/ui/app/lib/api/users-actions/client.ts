import { ListResponse } from '../../definitions.global';
import apiClient from '../api-client';
import {
	ICreateUserActionDto,
	IUpdateUserActionDto,
	IUserAction,
	IUserActionDTO,
	IUsersActionsListParams,
} from './definitions';

export class UsersActionsClient {
	async getAll(listParams: IUsersActionsListParams = {}): Promise<ListResponse<IUserActionDTO>> {
		const params = new URLSearchParams(listParams as Record<string, string>);
		return await apiClient.get(`/api/v1/users-actions?${params}`);
	}

	async getForUser(userId: string | number): Promise<IUserAction[]> {
		return await apiClient.get(`/api/v1/users/${userId}/actions`);
	}

	async getById(userId: string | number, actionId: string | number): Promise<IUserAction> {
		return await apiClient.get(`/api/v1/users/${userId}/actions/${actionId}`);
	}

	async create(userId: string | number, dto: ICreateUserActionDto): Promise<IUserAction> {
		const result = await apiClient.post(`/api/v1/users/${userId}/actions`, {
			body: JSON.stringify(dto),
		});
		return (await result.json()) as IUserAction;
	}

	async update(userId: string | number, actionId: string | number, dto: IUpdateUserActionDto): Promise<IUserAction> {
		const result = await apiClient.patch(`/api/v1/users/${userId}/actions/${actionId}`, {
			body: JSON.stringify(dto),
		});
		return (await result.json()) as IUserAction;
	}

	async delete(userId: string | number, actionId: string | number): Promise<IUserAction> {
		return await apiClient.delete(`/api/v1/users/${userId}/actions/${actionId}`);
	}
}
export const usersActionsClient = new UsersActionsClient();
