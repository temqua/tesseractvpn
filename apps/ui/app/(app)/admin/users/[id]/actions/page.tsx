import UserActionsClientSide from '@/features/users/components/actions';
import { usersSSRClient } from '@/features/users/lib/ssr-client';

export default async function UserActionsPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const response = await usersSSRClient.getActions(id);
	return <UserActionsClientSide userId={id} count={response.length} initialData={response}></UserActionsClientSide>;
}
