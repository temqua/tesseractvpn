'use client';
import ContentArea from '@/app/components/content-area';
import Table, { IColumn } from '@/app/components/table';
import { IUserAction } from '@/app/lib/api/users-actions/definitions';
import { usersActionsClient } from '@/app/lib/api/users-actions/client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

interface IUserActionsPageProps {
	userId: string;
	initialData: IUserAction[];
	count?: number;
}

const columns: IColumn<IUserAction>[] = [
	{
		label: 'ID',
		prop: 'id',
	},
	{
		label: 'Command',
		prop: 'command',
	},
	{
		label: 'Action',
		prop: 'action',
	},
	{
		label: 'Created At',
		prop: 'createdAt',
	},
];

export default function UserActionsClientSide({ userId, initialData, count }: IUserActionsPageProps) {
	const { data: fetched, isLoading } = useQuery({
		queryKey: ['user-actions', userId],
		queryFn: () => usersActionsClient.getForUser(userId),
		placeholderData: keepPreviousData,
		initialData,
	});

	const prepared: IUserAction[] =
		fetched?.map(action => ({
			id: action.id,
			userId: action.userId,
			command: action.command,
			action: action.action,
			createdAt: action.createdAt,
		})) ?? [];
	const total = fetched?.length ?? count ?? 0;

	return (
		<div>
			<ContentArea>
				<Table loading={isLoading} columns={columns} data={prepared} count={total} page={1} take={total} />
			</ContentArea>
		</div>
	);
}
