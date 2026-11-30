import { ISettingRow } from '@/app/lib/api/settings/definitions';
import GlobalSettingsClientSide from '@/features/settings/components/global';
import { settingsSSRClient } from '@/features/settings/lib/ssr-client';

export default async function SettingsPage() {
	const settings = await settingsSSRClient.getGlobal();
	const initialData: ISettingRow[] = settings.map(({ key, value, type, updatedAt }) => ({
		key,
		value,
		type,
		updatedAt: new Date(updatedAt).toLocaleString('ru-RU'),
	}));

	return <GlobalSettingsClientSide initialData={initialData} />;
}
