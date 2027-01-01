import { OrderDirection } from '@/app/lib/enums';
import AllPeers from '@/features/remnawave-peers/components/all';
import { remnawavePeersSSRClient } from '@/features/remnawave-peers/lib/ssr-client';
import { usersSSRClient } from '@/features/users/lib/ssr-client';
import { redirect } from 'next/navigation';

export default async function RemnawavePeersPage(props: {
	searchParams: Promise<{
		page?: string;
		take?: string;
		inboundTag?: string;
		peerEmail?: string;
		id?: string;
		username?: string;
		orderBy?: string;
		orderDirection?: OrderDirection;
	}>;
}) {
	const searchParams = await props.searchParams;
	const page = Number(searchParams.page) || 1;
	const take = Number(searchParams.take) || 25;
	const inboundTag = searchParams.inboundTag || '';
	const peerEmail = searchParams.peerEmail || '';
	const id = searchParams.id || '';
	const username = searchParams.username || '';
	const orderBy = searchParams.orderBy;
	const orderDirection = searchParams.orderDirection;

	if (!searchParams.page || !searchParams.take) {
		const params = new URLSearchParams();
		params.set('page', page.toString());
		params.set('take', take.toString());
		for (const [key, value] of Object.entries(searchParams)) {
			if (value) params.set(key, value);
		}
		redirect(`/keys/remnawave?${params.toString()}`);
	}

	const [response, inbounds, usersResponse] = await Promise.all([
		remnawavePeersSSRClient.getPeers({
			skip: (page - 1) * take,
			take,
			...(inboundTag && { inboundTag }),
			...(peerEmail && { peerEmail }),
			...(id && { id }),
			...(username && { username }),
			...(orderBy && { orderBy }),
			...(orderDirection && { orderDirection }),
		}),
		remnawavePeersSSRClient.getInbounds(),
		usersSSRClient.getAll({ take: 1000 }),
	]);

	const users = (usersResponse?.data ?? []).map(user => ({
		id: user.id,
		username: user.username,
	}));

	return (
		<AllPeers
			initialData={response.data}
			count={response.count}
			initialInbounds={inbounds}
			users={users}
		/>
	);
}
