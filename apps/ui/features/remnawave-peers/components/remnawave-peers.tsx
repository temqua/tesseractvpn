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
import apiClient from '@/app/lib/api/api-client';
import { UserRole } from '@/app/lib/enums';
import { useUser } from '@/app/(app)/user-provider';
import { Download, Trash } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { RemnawavePeerConfigResult, RemnawavePeerInbound, RemnawavePeerView } from '../lib/definitions';

function flag(countryCode: string): string {
	if (!/^[a-zA-Z]{2}$/.test(countryCode)) return '';
	return String.fromCodePoint(
		...countryCode
			.toUpperCase()
			.split('')
			.map(char => 0x1f1e6 + char.charCodeAt(0) - 65),
	);
}

function downloadFile(filename: string, content: string) {
	const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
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
				apiClient.get('/api/v1/keys/remnawave/peers/inbounds') as Promise<RemnawavePeerInbound[]>,
				apiClient.get('/api/v1/keys/remnawave/peers') as Promise<RemnawavePeerView[]>,
				apiClient.get('/api/v1/users?take=1000&orderBy=username&orderDirection=asc') as Promise<{
					data: { id: number; username: string }[];
				}>,
			]);
			setInbounds(inboundList);
			setPeers(peerList);
			setUsers(usersResponse?.data ?? []);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	}, []);

	useEffect(() => {
		if (user.role === UserRole.ADMIN) void load();
	}, [user.role, load]);

	const inboundItems = useMemo(
		() =>
			inbounds.map(inbound => ({
				value: inbound.inboundUuid,
				label: `${inbound.countries.map(flag).join(' ')} ${inbound.profileName} / ${inbound.inboundTag} :${inbound.port ?? '?'}`.trim(),
			})),
		[inbounds],
	);
	const userItems = useMemo(
		() => users.map(item => ({ value: String(item.id), label: `${item.username} (id ${item.id})` })),
		[users],
	);
	const peerRows = useMemo(
		() =>
			peers
				.filter(
					peer =>
						(!filters.inboundTag || peer.inboundTag === filters.inboundTag) &&
						(!filters.peer || peer.peerEmail === filters.peer) &&
						(!filters.id || peer.id === filters.id) &&
						(!filters.username || peer.user.username === filters.username),
				)
				.map(peer => ({
					id: peer.id,
					inboundTag: peer.inboundTag,
					peerEmail: peer.peerEmail,
					username: peer.user.username,
				})),
		[peers, filters],
	);
	const inboundFilterItems = useMemo(
		() => [...new Set(peers.map(peer => peer.inboundTag))].map(value => ({ value, label: value })),
		[peers],
	);
	const peerFilterItems = useMemo(
		() => [...new Set(peers.map(peer => peer.peerEmail))].map(value => ({ value, label: value })),
		[peers],
	);
	const idFilterItems = useMemo(
		() => [...new Set(peers.map(peer => peer.id))].map(value => ({ value, label: value })),
		[peers],
	);
	const usernameFilterItems = useMemo(
		() => [...new Set(peers.map(peer => peer.user.username))].map(value => ({ value, label: value })),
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
			const response = await apiClient.post('/api/v1/keys/remnawave/peers', {
				body: JSON.stringify({
					userId: Number(userId),
					inboundUuid,
					configName: configName.trim(),
				}),
			});
			const result = (await response.json()) as RemnawavePeerConfigResult;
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
			const result = (await apiClient.get(
				`/api/v1/keys/remnawave/peers/${id}/config`,
			)) as RemnawavePeerConfigResult;
			downloadFile(result.filename, result.config);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	const deletePeer = async (id: string, peerEmail: string) => {
		if (!window.confirm(`Удалить WireGuard-пира ${peerEmail}?`)) return;
		setError('');
		try {
			await apiClient.delete(`/api/v1/keys/remnawave/peers/${id}`);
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
					<Combobox
						items={inboundItems}
						value={inboundUuid || null}
						onValueChange={value => setInboundUuid(value ?? '')}
					>
						<ComboboxInput className="w-full" placeholder="Выберите WireGuard inbound" />
						<ComboboxContent>
							<ComboboxEmpty>Inbound не найден</ComboboxEmpty>
							<ComboboxList>
								{item => (
									<ComboboxItem key={item.value} value={item.value}>
										{item.label}
									</ComboboxItem>
								)}
							</ComboboxList>
						</ComboboxContent>
					</Combobox>

					<Combobox
						items={userItems}
						value={userId || null}
						onValueChange={value => {
							setUserId(value ?? '');
							if (value && !configName.trim()) {
								const selected = users.find(item => String(item.id) === value);
								if (selected) setConfigName(selected.username);
							}
						}}
					>
						<ComboboxInput className="w-full" placeholder="Выберите пользователя" />
						<ComboboxContent>
							<ComboboxEmpty>Пользователи не найдены</ComboboxEmpty>
							<ComboboxList>
								{item => (
									<ComboboxItem key={item.value} value={item.value}>
										{item.label}
									</ComboboxItem>
								)}
							</ComboboxList>
						</ComboboxContent>
					</Combobox>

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
											aria-label="Скачать .conf"
											onClick={() => downloadPeer(row.id)}
										>
											<Download />
										</button>
										<button
											type="button"
											title="Удалить"
											aria-label="Удалить"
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
								<th>
									<Combobox
										items={inboundFilterItems}
										value={filters.inboundTag || null}
										onValueChange={value =>
											setFilters(current => ({ ...current, inboundTag: value ?? '' }))
										}
									>
										<ComboboxInput className="w-full" showClear placeholder="Inbound tag" />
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
								</th>
								<th>
									<Combobox
										items={peerFilterItems}
										value={filters.peer || null}
										onValueChange={value =>
											setFilters(current => ({ ...current, peer: value ?? '' }))
										}
									>
										<ComboboxInput className="w-full" showClear placeholder="Peer" />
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
								</th>
								<th>
									<Combobox
										items={idFilterItems}
										value={filters.id || null}
										onValueChange={value =>
											setFilters(current => ({ ...current, id: value ?? '' }))
										}
									>
										<ComboboxInput className="w-full" showClear placeholder="ID" />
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
								</th>
								<th>
									<Combobox
										items={usernameFilterItems}
										value={filters.username || null}
										onValueChange={value =>
											setFilters(current => ({ ...current, username: value ?? '' }))
										}
									>
										<ComboboxInput className="w-full" showClear placeholder="Username" />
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
								</th>
								<th></th>
							</>
						}
					/>
				</div>
			</div>
		</ContentArea>
	);
}
