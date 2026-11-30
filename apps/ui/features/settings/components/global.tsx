'use client';

import ContentArea from '@/app/components/content-area';
import { Button } from '@/app/components/button';
import { Input } from '@/app/components/input';
import { Select } from '@/app/components/select';
import { Switch } from '@/app/components/switch';
import Table, { IColumn } from '@/app/components/table';
import { updateGlobalSetting } from '@/app/lib/actions/settings';
import { ISetting, ISettingRow } from '@/app/lib/api/settings/definitions';
import { useState } from 'react';

interface GlobalSettingsClientSideProps {
	initialData: ISettingRow[];
}

export default function GlobalSettingsClientSide({ initialData }: GlobalSettingsClientSideProps) {
	const [settings, setSettings] = useState(initialData);
	const handleSaved = (updated: ISetting) => {
		setSettings(current =>
			current.map(setting =>
				setting.key === updated.key
					? { ...updated, updatedAt: new Date(updated.updatedAt).toLocaleString('ru-RU') }
					: setting,
			),
		);
	};

	const columns: IColumn<ISettingRow>[] = [
		{ label: 'Ключ', prop: 'key' },
		{ label: 'Значение', prop: 'value' },
		{ label: 'Тип', prop: 'type' },
		{ label: 'Изменено', prop: 'updatedAt' },
		{
			label: 'Actions',
			actions: setting => <GlobalSettingActions setting={setting} onSaved={handleSaved} />,
		},
	];

	return (
		<ContentArea>
			<header className="mb-6">
				<h1 className="text-2xl font-semibold">Глобальные настройки</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Эти значения используются, если у пользователя нет персонального переопределения.
				</p>
			</header>
			<Table
				columns={columns}
				data={settings}
				count={settings.length}
				page={1}
				take={Math.max(settings.length, 25)}
			/>
		</ContentArea>
	);
}

function GlobalSettingActions({ setting, onSaved }: { setting: ISettingRow; onSaved: (setting: ISetting) => void }) {
	const [type, setType] = useState(setting.type);
	const [booleanValue, setBooleanValue] = useState(setting.value === 'true');
	const saveSetting = async (formData: FormData) => {
		const updated = await updateGlobalSetting(formData);
		onSaved(updated);
	};

	return (
		<form action={saveSetting} className="flex min-w-[320px] items-center gap-2">
			<input type="hidden" name="key" value={setting.key} />
			{type === 'BOOLEAN' ? (
				<>
					<input type="hidden" name="value" value={String(booleanValue)} />
					<Switch
						checked={booleanValue}
						onCheckedChange={setBooleanValue}
						aria-label={`Value for ${setting.key}`}
					/>
				</>
			) : (
				<Input
					name="value"
					type={type === 'NUMBER' ? 'number' : 'text'}
					step={type === 'NUMBER' ? 'any' : undefined}
					defaultValue={setting.value}
					aria-label={`Value for ${setting.key}`}
					className="min-w-0 flex-1"
				/>
			)}
			<Select
				name="type"
				value={type}
				aria-label={`Type for ${setting.key}`}
				onChange={event => setType(event.target.value as ISettingRow['type'])}
			>
				<option value="NUMBER">Number</option>
				<option value="STRING">String</option>
				<option value="BOOLEAN">Boolean</option>
			</Select>
			<Button type="submit">Сохранить</Button>
		</form>
	);
}
