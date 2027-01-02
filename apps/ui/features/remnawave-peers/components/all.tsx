'use client';

import ActionsCell from '@/app/components/actions-cell';
import { Button } from '@/app/components/button';
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from '@/app/components/combobox';
import ContentArea from '@/app/components/content-area';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/dialog';
import { FieldSet } from '@/app/components/field';
import FormField from '@/app/components/form-field';
import { Input } from '@/app/components/input';
import Table, { IColumn } from '@/app/components/table';
import { toast } from '@/app/components/toast';
import { createAction, deleteAction } from '@/app/lib/actions/remnawave-peers';
import { remnawavePeersClient } from '@/app/lib/api/remnawave-peers/client';
import type { RemnawavePeerInbound, RemnawavePeerView } from '@/app/lib/api/remnawave-peers/definitions';
import { usersClient } from '@/app/lib/api/users/client';
import { OrderDirection } from '@/app/lib/enums';
import { IListParams } from '@/app/lib/definitions.global';
import { useUpdateParams } from '@/app/lib/use-update-params';
import { downloadFile } from '@/app/lib/utils';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Trash } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';

interface Option {
	value: string;
	label: string;
}

interface PeerForm {
	inboundTag?: string;
	peerEmail?: string;
	id?: string;
	username?: string;
}

interface PeerFormWithOrder extends PeerForm {
	orderBy?: 'inboundTag' | 'peerEmail' | 'id';
	orderDirection?: OrderDirection;
}

interface RemnawavePeerRow {
	id: string;
	inboundTag: string;
	peerEmail: string;
	username: string;
}

function flag(countryCode: string): string {
	if (!/^[a-zA-Z]{2}$/.test(countryCode)) return '';
	return String.fromCodePoint(
		...countryCode
			.toUpperCase()
			.split('')
			.map(char => 0x1f1e6 + char.charCodeAt(0) - 65),
	);
}

function PeerCombobox({
	items,
	value,
	placeholder,
	onValueChange,
}: {
	items: Option[];
	value: string;
	placeholder: string;
	onValueChange: (value: string) => void;
}) {
	return (
		<Combobox items={items} value={value || null} onValueChange={next => onValueChange(next ?? '')}>
			<ComboboxInput className="w-full" placeholder={placeholder} />
			<ComboboxContent>
				<ComboboxEmpty>Нет значений</ComboboxEmpty>
				<ComboboxList>
					{item => (
						<ComboboxItem key={item.value} value={item.value}>
							{item.label}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}

function SubmitButton() {
	const { pending } = useFormStatus();
	return (
		<Button type="submit" disabled={pending}>
			{pending ? 'Создание...' : 'Создать'}
		</Button>
	);
}

interface RemnawavePeersAllProps {
	initialData: RemnawavePeerView[];
	count?: number;
	initialInbounds: RemnawavePeerInbound[];
	users: { id: number; username: string }[];
}

export default function RemnawavePeersAll({ initialData, count, initialInbounds, users }: RemnawavePeersAllProps) {
	const queryClient = useQueryClient();
	const searchParams = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();
	const updateParams = useUpdateParams(router, pathname);

	const page = Number(searchParams.get('page')) || 1;
	const take = Number(searchParams.get('take')) || 25;
	const inboundTag = searchParams.get('inboundTag') || '';
	const peerEmail = searchParams.get('peerEmail') || '';
	const id = searchParams.get('id') || '';
	const username = searchParams.get('username') || '';
	const orderBy = (searchParams.get('orderBy') as PeerFormWithOrder['orderBy']) || '';
	const orderDirection = (searchParams.get('orderDirection') as OrderDirection) || '';

	const [createOpen, setCreateOpen] = useState(false);
	const [deleteId, setDeleteId] = useState<string | null>(null);
	const [selectedInbound, setSelectedInbound] = useState('');
	const [selectedUser, setSelectedUser] = useState('');
	const [configName, setConfigName] = useState('');
	const [formError, setFormError] = useState<string | null>(null);

	const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const debouncedUpdateFilter = useCallback(
		(key: string, value: string) => {
			if (debounceTimer.current) clearTimeout(debounceTimer.current);
			debounceTimer.current = setTimeout(() => {
				updateParams({ [key]: value, page: 1 });
			}, 500);
		},
		[updateParams],
	);

	const inboundsQuery = useQuery({
		queryKey: ['remnawave-peers', 'inbounds'],
		queryFn: () => remnawavePeersClient.getInbounds(),
		initialData: initialInbounds,
	});

	const peersQuery = useQuery({
		queryKey: ['remnawave-peers', 'list', page, take, inboundTag, peerEmail, id, username, orderBy, orderDirection],
		queryFn: () => {
			const params: IListParams & PeerFormWithOrder = { skip: (page - 1) * take, take };
			if (inboundTag) params.inboundTag = inboundTag;
			if (peerEmail) params.peerEmail = peerEmail;
			if (id) params.id = id;
			if (username) params.username = username;
			if (orderBy) params.orderBy = orderBy;
			if (orderDirection) params.orderDirection = orderDirection;
			return remnawavePeersClient.list(params);
		},
		placeholderData: keepPreviousData,
		initialData: page === 1 ? { data: initialData, count: count ?? 0 } : undefined,
	});

	const peers = useMemo(() => peersQuery.data?.data ?? [], [peersQuery.data]);
	const inbounds = useMemo(() => inboundsQuery.data ?? [], [inboundsQuery.data]);

	const inboundItems: Option[] = useMemo(
		() =>
			inbounds.map(inbound => ({
				value: inbound.inboundTag,
				label: `${inbound.countries.map(flag).join(' ')} ${inbound.profileName} / ${inbound.inboundTag} :${inbound.port ?? '?'}`.trim(),
			})),
		[inbounds],
	);
	const userItems: Option[] = useMemo(
		() => users.map(item => ({ value: String(item.id), label: `${item.username} (id ${item.id})` })),
		[users],
	);

	const handleCreate = async (formData: FormData) => {
		setFormError(null);
		const result = await createAction(undefined, formData);
		if (result?.data) {
			downloadFile(result.data.filename, result.data.config);
			setCreateOpen(false);
			setSelectedInbound('');
			setSelectedUser('');
			setConfigName('');
			queryClient.invalidateQueries({ queryKey: ['remnawave-peers'] });
			return;
		}
		setFormError(result?.errors?.errors?.join(', ') ?? 'Unknown error');
	};

	const download = async (peerId: string) => {
		try {
			const result = await remnawavePeersClient.getConfig(peerId);
			downloadFile(result.filename, result.config);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : String(error));
		}
	};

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
	const handleSort = useCallback(
		(prop?: 'inboundTag' | 'peerEmail' | 'id' | 'username') => {
			if (!prop || prop === 'username') return;
			const newDirection = orderDirection ? (orderDirection === 'asc' ? 'desc' : 'asc') : 'asc';
			updateParams({ orderBy: prop, orderDirection: newDirection });
		},
		[orderDirection, updateParams],
	);

	const peerRows = useMemo<RemnawavePeerRow[]>(
		() =>
			peers.map(peer => ({
				id: peer.id,
				inboundTag: peer.inboundTag,
				peerEmail: peer.peerEmail,
				username: peer.user?.username ?? '—',
			})),
		[peers],
	);

	const columns: IColumn<RemnawavePeerRow>[] = [
		{ label: 'Inbound tag', prop: 'inboundTag', sortable: true },
		{ label: 'Peer', prop: 'peerEmail', sortable: true },
		{ label: 'ID', prop: 'id', sortable: true },
		{ label: 'Username', prop: 'username' },
		{
			label: 'Actions',
			actions: row => (
				<ActionsCell>
					<button type="button" title="Скачать .conf" onClick={() => download(row.id)}>
						<Download />
					</button>
					<button type="button" title="Удалить" onClick={() => setDeleteId(row.id)}>
						<Trash />
					</button>
				</ActionsCell>
			),
		},
	];

	const searchRow = useMemo(
		() => (
			<>
				<th>
					<Input
						type="search"
						placeholder="Inbound tag"
						defaultValue={inboundTag}
						onChange={event => debouncedUpdateFilter('inboundTag', event.target.value)}
					/>
				</th>
				<th>
					<Input
						type="search"
						placeholder="Peer"
						defaultValue={peerEmail}
						onChange={event => debouncedUpdateFilter('peerEmail', event.target.value)}
					/>
				</th>
				<th>
					<Input
						type="search"
						placeholder="ID"
						defaultValue={id}
						onChange={event => debouncedUpdateFilter('id', event.target.value)}
					/>
				</th>
				<th>
					<Input
						type="search"
						placeholder="Username"
						defaultValue={username}
						onChange={event => debouncedUpdateFilter('username', event.target.value)}
					/>
				</th>
				<th></th>
			</>
		),
		[debouncedUpdateFilter, inboundTag, peerEmail, id, username],
	);

	return (
		<div>
			<ContentArea>
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-xl font-semibold">Remnawave Peers</h1>
						<p className="text-sm opacity-70">WireGuard-пиры в Config Profiles Remnawave.</p>
					</div>
					<Button onClick={() => setCreateOpen(true)}>ADD</Button>
				</div>
				<Table
					searchRow={searchRow}
					columns={columns}
					data={peerRows}
					count={peersQuery.data?.count ?? 0}
					page={page}
					take={take}
					onChangePage={handlePageChange}
					onChangeTake={handleTakeChange}
					onSort={handleSort}
					loading={peersQuery.isLoading}
				/>
			</ContentArea>

			<Dialog open={createOpen} onOpenChange={setCreateOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Создать пира</DialogTitle>
					</DialogHeader>
					<form action={handleCreate}>
						<input type="hidden" name="inboundTag" value={selectedInbound} />
						<input type="hidden" name="userId" value={selectedUser} />
						<FieldSet>
							<FormField id="inbound" label="Inbound">
								<PeerCombobox
									items={inboundItems}
									value={selectedInbound}
									placeholder="Выберите WireGuard inbound"
									onValueChange={setSelectedInbound}
								/>
							</FormField>
							<FormField id="user" label="User (необязательно)">
								<PeerCombobox
									items={userItems}
									value={selectedUser}
									placeholder="Выберите пользователя"
									onValueChange={value => {
										setSelectedUser(value);
										if (value && !configName.trim()) {
											const selected = users.find(item => String(item.id) === value);
											if (selected) setConfigName(selected.username);
										}
									}}
								/>
							</FormField>
							{!selectedUser && (
								<FormField id="peerEmail" label="Peer email (для server-to-server)">
									<Input name="peerEmail" placeholder="peer@example.com" />
								</FormField>
							)}
							<FormField id="configName" label="Имя конфига">
								<Input
									name="configName"
									placeholder="Имя конфига (без .conf)"
									value={configName}
									onChange={event => setConfigName(event.target.value)}
								/>
							</FormField>
						</FieldSet>
						{formError && <p className="text-sm text-destructive">{formError}</p>}
						<DialogFooter>
							<Button variant="outline" type="button" onClick={() => setCreateOpen(false)}>
								Cancel
							</Button>
							<SubmitButton />
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={Boolean(deleteId)} onOpenChange={open => !open && setDeleteId(null)}>
				<DialogContent className="sm:max-w-sm">
					<DialogHeader>
						<DialogTitle>Confirm</DialogTitle>
					</DialogHeader>
					Are you sure you want to delete this peer?
					<DialogFooter>
						<Button variant="outline" onClick={() => setDeleteId(null)}>
							Cancel
						</Button>
						<Button
							onClick={() => {
								if (deleteId) deleteAction(deleteId, queryClient);
								setDeleteId(null);
							}}
						>
							Confirm
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
