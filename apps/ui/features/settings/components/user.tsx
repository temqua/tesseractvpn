'use client';

import ContentArea from '@/app/components/content-area';
import { Button } from '@/app/components/button';
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from '@/app/components/combobox';
import { Input } from '@/app/components/input';
import { Select } from '@/app/components/select';
import { Switch } from '@/app/components/switch';
import Table, { IColumn } from '@/app/components/table';
import { updateUserSetting } from '@/app/lib/actions/settings';
import { IUserSettingRow } from '@/app/lib/api/settings/definitions';
import { useUpdateParams } from '@/app/lib/use-update-params';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useMemo, useRef, useState } from 'react';

interface UserSettingsClientSideProps {
	initialData: IUserSettingRow[];
	count: number;
	keyName: string;
	globalValue: string | null;
	settings: { label: string; value: string }[];
	users: { label: string; value: string }[];
	userId: string;
	page: number;
	take: number;
}

export default function UserSettingsClientSide({
	initialData,
	count,
	keyName,
	globalValue,
	settings,
	users,
	userId,
	page,
	take,
}: UserSettingsClientSideProps) {
	const updateParams = useUpdateParams(useRouter(), usePathname());
	const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const debouncedUpdateFilter = useCallback(
		(key: string, value: string) => {
			if (debounceTimer.current) clearTimeout(debounceTimer.current);
			debounceTimer.current = setTimeout(() => {
				updateParams({ [key]: value, page: 1 }); // сброс страницы при новом фильтре
			}, 500);
		},
		[updateParams],
	);
	const columns: IColumn<IUserSettingRow>[] = [
		{ label: 'User', prop: 'userId' },
		{ label: 'Setting key', prop: 'settingKey' },
		{ label: `Override: ${keyName}`, prop: 'overrideLabel' },
		{ label: 'Effective value', prop: 'effectiveValue' },
		{
			label: 'Actions',
			actions: row => (
				<form action={updateUserSetting} className="flex min-w-[340px] items-center gap-2">
					<input type="hidden" name="userId" value={row.userId} />
					<input type="hidden" name="key" value={keyName} />
					{row.type === 'BOOLEAN' ? (
						<UserBooleanOverride
							key={`${row.userId}:${row.settingValue}:${globalValue}`}
							userId={row.userId}
							keyName={keyName}
							value={row.settingValue || globalValue || 'false'}
						/>
					) : (
						<Input
							name="value"
							type={row.type === 'NUMBER' ? 'number' : 'text'}
							step={row.type === 'NUMBER' ? 'any' : undefined}
							defaultValue={row.settingValue}
							placeholder={globalValue ?? 'Value'}
							aria-label={`${keyName} for user ${row.userId}`}
							className="min-w-0 flex-1"
						/>
					)}
					<Button type="submit" size="sm">
						Save
					</Button>
					<Button type="submit" name="clear" value="true" variant="outline" size="sm">
						Reset
					</Button>
				</form>
			),
		},
	];
	const searchRow = useMemo(
		() => (
			<>
				<th>
					<Combobox
						items={users}
						value={userId || undefined}
						onValueChange={value => {
							debouncedUpdateFilter('userId', value ?? '');
						}}
					>
						<ComboboxInput placeholder="Select user" />
						<ComboboxContent>
							<ComboboxEmpty>No users found.</ComboboxEmpty>
							<ComboboxList>
								{item => (
									<ComboboxItem key={item.value} value={item.value}>
										{item.label}
									</ComboboxItem>
								)}
							</ComboboxList>
						</ComboboxContent>
					</Combobox>
				</th>
				<th>
					<Select
						value={keyName}
						aria-label="Filter by setting key"
						onChange={event => updateParams({ key: event.target.value, page: 1 })}
					>
						{settings.map(setting => (
							<option key={setting.value} value={setting.value}>
								{setting.label}
							</option>
						))}
					</Select>
				</th>
				<th></th>
				<th></th>
				<th></th>
			</>
		),
		[settings, updateParams, userId, users, keyName],
	);

	const handlePageChange = useCallback(
		(newPage: number | ((current: number) => number)) => {
			const resolved = typeof newPage === 'function' ? newPage(page) : newPage;
			updateParams({ page: resolved });
		},
		[page, updateParams],
	);
	const handleTakeChange = useCallback(
		(newTake: number | ((current: number) => number)) => {
			const resolved = typeof newTake === 'function' ? newTake(take) : newTake;
			updateParams({ take: resolved, page: 1 });
		},
		[take, updateParams],
	);

	return (
		<ContentArea>
			<header className="mb-6">
				<h1 className="text-2xl font-semibold">User Settings</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Per-user values override the corresponding global setting.
				</p>
			</header>
			<Table
				columns={columns}
				data={initialData}
				count={count}
				page={page}
				take={take}
				searchRow={searchRow}
				onChangePage={handlePageChange}
				onChangeTake={handleTakeChange}
			/>
		</ContentArea>
	);
}

function UserBooleanOverride({ userId, keyName, value }: { userId: number; keyName: string; value: string }) {
	const [enabled, setEnabled] = useState(value === 'true');

	return (
		<>
			<input type="hidden" name="value" value={String(enabled)} />
			<Switch checked={enabled} onCheckedChange={setEnabled} aria-label={`${keyName} for user ${userId}`} />
		</>
	);
}
