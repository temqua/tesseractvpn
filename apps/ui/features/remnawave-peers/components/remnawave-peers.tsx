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
import { Input } from '@/app/components/input';
import Table from '@/app/components/table';
import { remnawavePeersClient } from '@/app/lib/api/remnawave-peers/client';
import type {
	RemnawavePeerConfigResult,
	RemnawavePeerInbound,
	RemnawavePeerView,
} from '@/app/lib/api/remnawave-peers/definitions';
import { usersClient } from '@/app/lib/api/users/client';
import { UserRole } from '@/app/lib/enums';
import { useUser } from '@/app/(app)/user-provider';
import { Download, Trash } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface Option {
	value: string;
	label: string;
}

const FILTER_FIELDS = [
	['inboundTag', 'Inbound tag'],
	['peer', 'Peer'],
	['id', 'ID'],
	['username', 'Username'],
] as const;

function flag(countryCode: string): string {
	if (!/^[a-zA-Z]{2}$/.test(countryCode)) return '';
	return String.fromCodePoint(
		...countryCode
			.toUpperCase()
			.split('')
			.map(char => 0x1f1e6 + char.charCodeAt(0) - 65),
	);
}

function uniqueOptions(values: string[]): Option[] {
	return [...new Set(values)].map(value => ({ value, label: value }));
}

function downloadFile(filename: string, content: string) {
	const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
}

function PeerCombobox({
	items,
	value,
	placeholder,
	onValueChange,
	showClear = false,
}: {
	items: Option[];
	value: string;
	placeholder: string;
	onValueChange: (value: string) => void;
	showClear?: boolean;
}) {
	return (
		<Combobox items={items} value={value || null} onValueChange={next => onValueChange(next ?? '')}>
			<ComboboxInput className="w-full" showClear={showClear} placeholder={placeholder} />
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

export default function RemnawavePeers() {
	const user = useUser();
	const [inbounds, setInbounds] = useState<RemnawavePeerInbound[]>([]);
	const [peers, setPeers] = useState<RemnawavePeerView[]>([]);
	const [users, setUsers] = useState<{ id: number; username: string }[]>([]);
	const [inboundUuid, setInboundUuid] = useState('');
	const [userId, setUserId] = useState('');
	const [configName, setConfigName] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');
	const [created, setCreated] = useState<RemnawavePeerConfigResult | null>(null);
	const [filters, setFilters] = useState({
		inboundTag: '',
		peer: '',
		id: '',
		username: '',
	});

	const load = useCallback(async () => {
		setError('');
		try {
			const [inboundList, peerList, usersResponse] = await Promise.all([
				remnawavePeersClient.getInbounds(),
				remnawavePeersClient.list(),
				usersClient.getAll({ take: 1000 }),
			]);
			setInbounds(inboundList);
			setPeers(peerList);
			setUsers(
				(usersResponse?.data ?? []).map(item => ({
					id: item.id,
					username: item.username,
				})),
			);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	}, []);

	useEffect(() => {
		if (user.role === UserRole.ADMIN) void load();
	}, [user.role, load]);

	const inboundItems = useMemo<Option[]>(
		() =>
			inbounds.map(inbound => ({
				value: inbound.inboundUuid,
				label: `${inbound.countries.map(flag).join(' ')} ${inbound.profileName} / ${inbound.inboundTag} :${inbound.port ?? '?'}`.trim(),
			})),
		[inbounds],
	);
	const userItems = useMemo<Option[]>(
		() => users.map(item => ({ value: String(item.id), label: `${item.username} (id ${item.id})` })),
		[users],
	);

	const filteredPeers = useMemo(
		() =>
			peers.filter(
				peer =>
					(!filters.inboundTag || peer.inboundTag === filters.inboundTag) &&
					(!filters.peer || peer.peerEmail === filters.peer) &&
					(!filters.id || peer.id === filters.id) &&
					(!filters.username || peer.user.username === filters.username),
			),
		[peers, filters],
	);
	const peerRows = useMemo(
		() =>
			filteredPeers.map(peer => ({
				id: peer.id,
				inboundTag: peer.inboundTag,
				peerEmail: peer.peerEmail,
				username: peer.user.username,
			})),
		[filteredPeers],
	);

	const filterOptions = useMemo(
		() => ({
			inboundTag: uniqueOptions(peers.map(peer => peer.inboundTag)),
			peer: uniqueOptions(peers.map(peer => peer.peerEmail)),
			id: uniqueOptions(peers.map(peer => peer.id)),
			username: uniqueOptions(peers.map(peer => peer.user.username)),
		}),
		[peers],
	);

	if (user.role && user.role !== UserRole.ADMIN) {
		return <ContentArea>Доступ только для администраторов</ContentArea>;
	}

	const createPeer = async () => {
		if (!inboundUuid || !userId || !configName.trim()) return;
		setLoading(true);
		setError('');
		setCreated(null);
		try {
			const result = await remnawavePeersClient.create({
				userId: Number(userId),
				inboundUuid,
				configName: configName.trim(),
			});
			setCreated(result);
			setUserId('');
			setConfigName('');
			await load();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setLoading(false);
		}
	};

	const downloadPeer = async (id: string) => {
		setError('');
		try {
			const result = await remnawavePeersClient.getConfig(id);
			downloadFile(result.filename, result.config);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	const deletePeer = async (id: string, peerEmail: string) => {
		if (!window.confirm(`Удалить WireGuard-пира ${peerEmail}?`)) return;
		setError('');
		try {
			await remnawavePeersClient.remove(id);
			if (created?.peer.id === id) setCreated(null);
			await load();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	return (
		<ContentArea>
			<div className="flex flex-col gap-6">
				<div>
					<h1 className="text-xl font-semibold">Remnawave Peers</h1>
					<p className="text-sm opacity-70">WireGuard-пиры в Config Profiles Remnawave.</p>
				</div>

				{error && <div className="rounded border border-red-500 p-3 text-red-500">{error}</div>}

				<div className="flex flex-col gap-3 rounded border p-4">
					<h2 className="font-semibold">Создать пира</h2>
					{!loading && inbounds.length === 0 && (
						<div className="text-sm text-yellow-500">
							В Remnawave не найдено ни одного inbound’а с протоколом wireguard.
						</div>
					)}
					<PeerCombobox
						items={inboundItems}
						value={inboundUuid}
						placeholder="Выберите WireGuard inbound"
						onValueChange={setInboundUuid}
					/>
					<PeerCombobox
						items={userItems}
						value={userId}
						placeholder="Выберите пользователя"
						onValueChange={value => {
							setUserId(value);
							if (value && !configName.trim()) {
								const selected = users.find(item => String(item.id) === value);
								if (selected) setConfigName(selected.username);
							}
						}}
					/>
					<Input
						placeholder="Имя конфига (без .conf)"
						value={configName}
						onChange={event => setConfigName(event.target.value)}
					/>
					<div>
						<Button
							type="button"
							disabled={loading || !inboundUuid || !userId || !configName.trim()}
							onClick={createPeer}
						>
							{loading ? 'Создание...' : 'Создать и скачать .conf'}
						</Button>
					</div>
				</div>

				{created && (
					<div className="flex flex-col gap-2 rounded border border-green-600 p-4">
						<div>
							Пир {created.peer.peerEmail} создан: {created.peer.inboundTag}
						</div>
						<div>
							<Button type="button" onClick={() => downloadFile(created.filename, created.config)}>
								Скачать {created.filename}
							</Button>
						</div>
					</div>
				)}

				<div className="flex flex-col gap-3">
					<h2 className="font-semibold">Пиры</h2>
					<Table
						columns={[
							{ label: 'Inbound tag', prop: 'inboundTag' },
							{ label: 'Peer', prop: 'peerEmail' },
							{ label: 'ID', prop: 'id' },
							{ label: 'Username', prop: 'username' },
							{
								label: 'Actions',
								actions: row => (
									<ActionsCell>
										<button
											type="button"
											title="Скачать .conf"
											onClick={() => downloadPeer(row.id)}
										>
											<Download />
										</button>
										<button
											type="button"
											title="Удалить"
											onClick={() => deletePeer(row.id, row.peerEmail)}
										>
											<Trash />
										</button>
									</ActionsCell>
								),
							},
						]}
						data={peerRows}
						count={peerRows.length}
						page={1}
						take={Math.max(peerRows.length, 1)}
						searchRow={
							<>
								{FILTER_FIELDS.map(([key, placeholder]) => (
									<th key={key}>
										<PeerCombobox
											items={filterOptions[key]}
											value={filters[key]}
											placeholder={placeholder}
											showClear
											onValueChange={value =>
												setFilters(current => ({ ...current, [key]: value }))
											}
										/>
									</th>
								))}
								<th></th>
							</>
						}
					/>
				</div>
			</div>
		</ContentArea>
	);
}
