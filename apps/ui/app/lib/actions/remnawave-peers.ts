import { toast } from '@/app/components/toast';
import { RemnawavePeerFormSchema, RemnawavePeerFormState } from '@/features/remnawave-peers/lib/definitions';
import { QueryClient } from '@tanstack/react-query';
import { treeifyError } from 'zod';
import { remnawavePeersClient } from '../api/remnawave-peers/client';

export async function createAction(state: RemnawavePeerFormState, formData: FormData) {
	const rawUserId = formData.get('userId') as string;
	const peerEmail = ((formData.get('peerEmail') as string) ?? '').trim();
	const body = {
		userId: rawUserId ? Number(rawUserId) : undefined,
		peerEmail: peerEmail || undefined,
		inboundTag: (formData.get('inboundTag') as string) ?? '',
		configName: (formData.get('configName') as string) ?? '',
	};
	const validatedFields = RemnawavePeerFormSchema.safeParse(body);
	if (!validatedFields.success) {
		return {
			errors: treeifyError(validatedFields.error),
		};
	}
	try {
		const data = await remnawavePeersClient.create(validatedFields.data);
		toast.success(`Peer ${data.peer.peerEmail} created`);
		return { data };
	} catch (err) {
		return {
			errors: {
				errors: [err instanceof Error ? err.message : String(err)],
			},
		};
	}
}

export async function deleteAction(id: string, queryClient: QueryClient) {
	try {
		await remnawavePeersClient.remove(id);
		toast.success('Peer deleted');
	} catch (err) {
		toast.error(err instanceof Error ? err.message : String(err));
	}
	queryClient.invalidateQueries({ queryKey: ['remnawave-peers'] });
}
