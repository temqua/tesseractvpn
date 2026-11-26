import { OrderDirection } from '@/app/lib/enums';
import ActionsClientSide from '@/features/users-actions/components/all';
import { usersActionsSSRClient } from '@/features/users-actions/lib/ssr-client';
import { usersSSRClient } from '@/features/users/lib/ssr-client';
import { redirect } from 'next/navigation';

export default async function ActionsPage(props: {
	searchParams: Promise<{
		page?: string;
		take?: string;
		id?: string;
		userId?: string;
		username?: string;
		command?: string;
		action?: string;
		from?: string;
		to?: string;
		orderBy?: string;
		orderDirection?: OrderDirection;
	}>;
}) {
	const searchParams = await props.searchParams;

	const page = Number(searchParams.page) || 1;
	const take = Number(searchParams.take) || 25;
	const id = searchParams.id || '';
	const userId = searchParams.userId || '';
	const username = searchParams.username || '';
	const command = searchParams.command || '';
	const action = searchParams.action || '';
	const from = searchParams.from;
	const to = searchParams.to;
	const orderBy = searchParams.orderBy || '';
	const orderDirection = searchParams.orderDirection || '';
	if (!searchParams.page || !searchParams.take) {
		const params = new URLSearchParams();
		params.set('page', page.toString());
		params.set('take', take.toString());
		for (const [key, value] of Object.entries(searchParams)) {
			if (value) {
				params.set(key, value);
			}
		}
		redirect(`/admin/actions?${params.toString()}`);
	}

	const actionsPromise = usersActionsSSRClient.getAll({
		skip: (page - 1) * take,
		take,
		...(id && { id }),
		...(userId && { userId }),
		...(username && { username }),
		...(command && { command }),
		...(action && { action }),
		...(from && { from }),
		...(to && { to }),
		...(orderBy && { orderBy }),
		...(orderDirection && { orderDirection }),
	});
	const usersPromise = usersSSRClient.getAll({
		select: ['id', 'username'],
	});

	const [response, usersResponse] = await Promise.all([actionsPromise, usersPromise]);
	return (
		<ActionsClientSide
			initialData={response.data.map(record => ({
				id: record.id,
				userId: record.userId,
				username: record.user.username,
				command: record.command,
				action: record.action,
				createdAt: record.createdAt,
			}))}
			users={usersResponse.data.map(user => ({
				value: user.id.toString(),
				label: user.username,
			}))}
			count={response.count}
		/>
	);
}
