import { IUserSettingRow } from '@/app/lib/api/settings/definitions';
import UserSettingsClientSide from '@/features/settings/components/user';
import { settingsSSRClient } from '@/features/settings/lib/ssr-client';
import { usersSSRClient } from '@/features/users/lib/ssr-client';
import { redirect } from 'next/navigation';

export default async function UserSettingsPage(props: {
	searchParams: Promise<{ page?: string; take?: string; userId?: string; key?: string }>;
}) {
	const searchParams = await props.searchParams;
	const page = Number(searchParams.page) || 1;
	const take = Number(searchParams.take) || 25;
	const userId = searchParams.userId ? Number(searchParams.userId) : undefined;
	const globalSettings = await settingsSSRClient.getGlobal();
	const requestedKey = searchParams.key?.trim();
	const keyName = globalSettings.some(setting => setting.key === requestedKey)
		? requestedKey!
		: (globalSettings[0]?.key ?? '');

	if (!searchParams.page || !searchParams.take || requestedKey !== (keyName || undefined)) {
		const params = new URLSearchParams({ page: String(page), take: String(take) });
		if (keyName) params.set('key', keyName);
		if (userId !== undefined) params.set('userId', String(userId));
		redirect(`/admin/user-settings?${params.toString()}`);
	}

	const [response, usersResponse] = await Promise.all([
		settingsSSRClient.getUsers({
			skip: (page - 1) * take,
			take,
			userId,
			...(keyName && { key: keyName }),
		}),
		usersSSRClient.getAll({ select: ['id', 'username'] }),
	]);
	const initialData: IUserSettingRow[] = keyName
		? response.data.map(user => ({
				userId: user.userId,
				settingKey: keyName,
				overrideLabel: user.settingValue ?? 'Default',
				settingValue: user.settingValue ?? '',
				effectiveValue: user.effectiveValue ?? response.globalValue ?? '—',
				type: user.type ?? response.type ?? 'STRING',
			}))
		: [];
	const users = usersResponse.data.map(user => ({
		label: user.username,
		value: String(user.id),
	}));

	return (
		<UserSettingsClientSide
			initialData={initialData}
			count={response.count}
			keyName={keyName}
			globalValue={response.globalValue}
			settings={globalSettings.map(({ key }) => ({ label: key, value: key }))}
			users={users}
			userId={userId !== undefined ? String(userId) : ''}
			page={page}
			take={take}
		/>
	);
}
