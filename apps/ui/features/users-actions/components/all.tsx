'use client';

import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from '@/app/components/combobox';
import { Button } from '@/app/components/button';
import { Calendar } from '@/app/components/calendar';
import ContentArea from '@/app/components/content-area';
import { Input } from '@/app/components/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/app/components/popover';
import Table, { IColumn } from '@/app/components/table';
import { usersActionsClient } from '@/app/lib/api/users-actions/client';
import { IUserActionUI, IUsersActionsListParams } from '@/app/lib/api/users-actions/definitions';
import { OrderDirection } from '@/app/lib/enums';
import { useUpdateParams } from '@/app/lib/use-update-params';
import { formatISODate } from '@/app/lib/utils';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { parseISO } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useRef, useState } from 'react';

interface IActionsPageProps {
	count: number;
	initialData: IUserActionUI[];
	users: {
		label: string;
		value: string;
	}[];
}

const baseColumns: IColumn<IUserActionUI>[] = [
	{
		label: 'ID',
		prop: 'id',
		sortable: true,
	},
	{
		label: 'User ID',
		prop: 'userId',
		sortable: true,
	},
	{
		label: 'Username',
		prop: 'username',
	},
	{
		label: 'Command',
		prop: 'command',
		sortable: true,
	},
	{
		label: 'Action',
		prop: 'action',
		sortable: true,
	},
	{
		label: 'Created At',
		prop: 'createdAt',
		sortable: true,
	},
];

interface IUserActionForm {
	id?: string;
	userId?: string;
	username?: string;
	command?: string;
	action?: string;
	createdAt?: string;
	from?: string;
	to?: string;
}

interface IUserActionFormWithOrder extends IUserActionForm {
	orderBy?: keyof IUserActionForm;
	orderDirection?: OrderDirection;
}

export default function ActionsClientSide({ initialData, count, users }: IActionsPageProps) {
	const searchParams = useSearchParams();
	const id = searchParams.get('id') || '';
	const userId = searchParams.get('userId') || '';
	const username = searchParams.get('username') || '';
	const command = searchParams.get('command') || '';
	const action = searchParams.get('action') || '';
	const from = searchParams.get('from') ?? undefined;
	const to = searchParams.get('to') ?? undefined;
	const page = Number(searchParams.get('page')) || 1;
	const take = Number(searchParams.get('take')) || 25;
	const orderBy = (searchParams.get('orderBy') as keyof IUserActionForm) || '';
	const orderDirection = (searchParams.get('orderDirection') as OrderDirection) || '';
	const [isCreatedAtOpened, setCreatedAtOpened] = useState(false);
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

	const { data: fetched, isLoading } = useQuery({
		queryKey: [
			'user-actions',
			page,
			take,
			id,
			userId,
			username,
			command,
			action,
			from,
			to,
			orderBy,
			orderDirection,
		],
		queryFn: () => {
			const params: IUsersActionsListParams & IUserActionFormWithOrder = { skip: (page - 1) * take, take };
			if (id) params.id = id;
			if (userId) params.userId = userId;
			if (username) params.username = username;
			if (command) params.command = command;
			if (action) params.action = action;
			if (from) params.from = from;
			if (to) params.to = to;
			if (orderBy) params.orderBy = orderBy;
			if (orderDirection) params.orderDirection = orderDirection;
			return usersActionsClient.getAll(params).then(response => ({
				...response,
				data: response.data.map(
					record =>
						({
							id: record.id,
							userId: record.userId,
							username: record.user.username,
							command: record.command,
							action: record.action,
							createdAt: record.createdAt,
						}) as IUserActionUI,
				),
			}));
		},
		placeholderData: keepPreviousData,
		initialData: page === 1 ? { data: initialData, count: count ?? 0 } : undefined,
	});

	const handleSort = useCallback(
		(prop?: keyof IUserActionUI) => {
			if (!prop) {
				return;
			}
			const newDirection = orderDirection ? (orderDirection === 'asc' ? 'desc' : 'asc') : 'asc';
			updateParams({ orderBy: prop, orderDirection: newDirection });
		},
		[orderDirection, updateParams],
	);

	const handlePageChange = useCallback(
		(newPage: number | ((p: number) => number)) => {
			const resolved = typeof newPage === 'function' ? newPage(page) : newPage;
			updateParams({ page: resolved });
		},
		[page, updateParams],
	);

	const handleTakeChange = useCallback(
		(newTake: number | ((t: number) => number)) => {
			const resolved = typeof newTake === 'function' ? newTake(take) : newTake;
			updateParams({ take: resolved, page: 1 });
		},
		[take, updateParams],
	);

	const searchRow = useMemo(
		() => (
			<>
				<th>
					<Input
						type="search"
						placeholder="ID"
						defaultValue={id}
						onChange={event => debouncedUpdateFilter('id', event.target.value)}
					/>
				</th>
				<th>
					<Combobox
						items={users}
						value={userId || undefined}
						onValueChange={value => {
							debouncedUpdateFilter('userId', value ?? '');
						}}
					>
						<ComboboxInput placeholder="Select user"></ComboboxInput>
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
					<Input
						type="search"
						placeholder="Username"
						defaultValue={username}
						onChange={event => debouncedUpdateFilter('username', event.target.value)}
					/>
				</th>
				<th>
					<Input
						type="search"
						placeholder="Command"
						defaultValue={command}
						onChange={event => debouncedUpdateFilter('command', event.target.value)}
					/>
				</th>
				<th>
					<Input
						type="search"
						placeholder="Action"
						defaultValue={action}
						onChange={event => debouncedUpdateFilter('action', event.target.value)}
					/>
				</th>
				<th>
					<Popover open={isCreatedAtOpened} onOpenChange={setCreatedAtOpened}>
						<PopoverTrigger
							render={
								<Button variant="outline" id="createdAt" className="justify-start w-full">
									<CalendarIcon data-icon="inline-start" />
									{from ? (
										to ? (
											<>
												{formatISODate(from)} - {formatISODate(to)}
											</>
										) : (
											<>{formatISODate(from)}</>
										)
									) : (
										<span>Select date</span>
									)}
								</Button>
							}
						/>
						<PopoverContent className="w-auto overflow-hidden p-0" align="start">
							<Calendar
								mode="range"
								selected={{
									from: from ? parseISO(from) : undefined,
									to: to ? parseISO(to) : undefined,
								}}
								defaultMonth={from ? parseISO(from) : undefined}
								captionLayout="dropdown"
								onSelect={date => {
									if (date?.from && date?.to) {
										updateParams({
											from: formatISODate(date.from),
											to: formatISODate(date.to),
											page: 1,
										});
									}
								}}
							/>
						</PopoverContent>
					</Popover>
				</th>
			</>
		),
		[
			action,
			command,
			debouncedUpdateFilter,
			from,
			id,
			isCreatedAtOpened,
			to,
			updateParams,
			userId,
			username,
			users,
		],
	);

	return (
		<div>
			<ContentArea>
				<Table
					loading={isLoading}
					page={page}
					take={take}
					searchRow={searchRow}
					columns={baseColumns}
					count={fetched?.count ?? 0}
					data={fetched?.data ?? []}
					onChangePage={handlePageChange}
					onChangeTake={handleTakeChange}
					onSort={handleSort}
				/>
			</ContentArea>
		</div>
	);
}
