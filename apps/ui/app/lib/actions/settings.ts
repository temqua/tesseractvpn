'use server';

import { revalidatePath } from 'next/cache';
import { settingsSSRClient } from '@/features/settings/lib/ssr-client';

export async function updateGlobalSetting(formData: FormData) {
	const key = formData.get('key');
	const value = formData.get('value');
	const type = formData.get('type');
	if (typeof key !== 'string' || !key.trim()) {
		throw new Error('Invalid setting key');
	}
	if (typeof value !== 'string') {
		throw new Error('Invalid setting value');
	}
	if (type === 'NUMBER' && !Number.isFinite(Number(value))) {
		throw new Error('Setting value must be a number');
	}
	if (type === 'BOOLEAN' && value !== 'true' && value !== 'false') {
		throw new Error('Setting value must be true or false');
	}
	if (type !== 'NUMBER' && type !== 'STRING' && type !== 'BOOLEAN') {
		throw new Error('Invalid setting type');
	}
	const setting = await settingsSSRClient.setGlobalSetting(key, value, type);
	revalidatePath('/admin/settings');
	return setting;
}

export async function updateUserSetting(formData: FormData) {
	const userId = Number(formData.get('userId'));
	const key = formData.get('key');
	const value = formData.get('value');
	const clear = formData.get('clear') === 'true';
	if (!Number.isInteger(userId) || userId < 1) {
		throw new Error('Invalid user id');
	}
	if (typeof key !== 'string' || !key.trim()) {
		throw new Error('Invalid setting key');
	}
	if (clear) {
		await settingsSSRClient.clearUserSetting(userId, key);
	} else {
		if (typeof value !== 'string') {
			throw new Error('Invalid setting value');
		}
		await settingsSSRClient.setUserSetting(userId, key, value);
	}
	revalidatePath('/admin/user-settings');
}
