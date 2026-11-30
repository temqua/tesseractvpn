import ssrClient from '@/app/lib/api/ssr-client';
import { ISetting, IUserSettingsResponse, SettingType } from '@/app/lib/api/settings/definitions';

export class SettingsSSRClient {
	async getGlobal(): Promise<ISetting[]> {
		return await ssrClient.get('/api/v1/admin/settings');
	}

	async setGlobalSetting(key: string, value: string, type: SettingType): Promise<ISetting> {
		const response = await ssrClient.patch(`/api/v1/admin/settings/${encodeURIComponent(key)}`, {
			body: JSON.stringify({ value, type }),
		});
		return await response.json();
	}

	async getUsers(params: {
		skip: number;
		take: number;
		userId?: number;
		key?: string;
	}): Promise<IUserSettingsResponse> {
		const query = new URLSearchParams({
			skip: String(params.skip),
			take: String(params.take),
			...(params.userId ? { userId: String(params.userId) } : {}),
			...(params.key ? { key: params.key } : {}),
		});
		return await ssrClient.get(`/api/v1/admin/user-settings?${query}`);
	}

	async setUserSetting(userId: number, key: string, value: string) {
		return await ssrClient.patch(`/api/v1/admin/user-settings/${userId}/${encodeURIComponent(key)}`, {
			body: JSON.stringify({ value }),
		});
	}

	async clearUserSetting(userId: number, key: string) {
		return await ssrClient.delete(`/api/v1/admin/user-settings/${userId}/${encodeURIComponent(key)}`);
	}
}

export const settingsSSRClient = new SettingsSSRClient();
