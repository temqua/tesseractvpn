import type { Message } from 'node-telegram-bot-api';
import { basename } from 'path';
import bot from '../../bot';
import { CmdCode, RemnawavePeerCommand } from '../../enums';
import { globalHandler } from '../../global.handler';
import logger from '../../logger';
import { UsersClient } from '../users/users.client';
import { getConfirmDeleteButtons, getInboundButtons, getPeerButtons } from './remnawave-peers.buttons';
import { RemnawavePeersClient } from './remnawave-peers.client';
import {
	RemnawavePeerConfigResult,
	RemnawavePeerInbound,
	RemnawavePeerView,
	RemnawavePeersContext,
} from './remnawave-peers.types';

export class RemnawavePeersService {
	constructor(
		private client: RemnawavePeersClient = new RemnawavePeersClient(),
		private usersClient: UsersClient = new UsersClient(),
	) {}

	private params = new Map<string, unknown>();

	async handle(context: RemnawavePeersContext, message: Message | null | undefined) {
		if (!message?.chat?.id) return;
		try {
			switch (context[CmdCode.Command]) {
				case RemnawavePeerCommand.Create:
					await this.showInbounds(message.chat.id);
					break;
				case RemnawavePeerCommand.SelectInbound:
					await this.selectInbound(message.chat.id, context);
					break;
				case RemnawavePeerCommand.List:
					await this.list(message.chat.id);
					break;
				case RemnawavePeerCommand.UserPeers:
					await this.listByUser(message.chat.id, context.userId);
					break;
				case RemnawavePeerCommand.Download:
					await this.download(message.chat.id, context);
					break;
				case RemnawavePeerCommand.Delete:
					await this.deletePrompt(message.chat.id, context);
					break;
				case RemnawavePeerCommand.ConfirmDelete:
					await this.confirmDelete(message.chat.id, context);
					break;
			}
		} catch (error) {
			await bot.sendMessage(message.chat.id, `Remnawave Peers error: ${this.errorMessage(error)}`);
			logger.error(`[${basename(__filename)}]: ${this.errorMessage(error)}`);
		}
	}

	async handleMessage(message: Message) {
		const chatId = message.chat.id;
		if (this.params.get('awaitingConfigName')) {
			const userId = this.params.get('userId') as number | undefined;
			const peerEmail = this.params.get('peerEmail') as string | undefined;
			const inbound = this.params.get('inbound') as RemnawavePeerInbound | undefined;
			const configName = (message.text ?? '').trim();
			if ((!userId && !peerEmail) || !inbound || !configName) {
				await bot.sendMessage(chatId, 'Enter config name');
				return;
			}
			try {
				const result = await this.client.create({
					...(userId ? { userId } : { peerEmail }),
					inboundTag: inbound.inboundTag,
					configName,
				});
				await bot.sendDocument(
					chatId,
					Buffer.from(result.config, 'utf8'),
					{},
					{ filename: result.filename, contentType: 'text/plain' },
				);
				await bot.sendMessage(
					chatId,
					`Peer created\nUser: ${result.peer.user?.username ?? '—'} (id ${result.peer.userId ?? '—'})\nPeer email: ${result.peer.peerEmail}\nInbound: ${result.peer.inboundTag}`,
				);
				this.reset();
				globalHandler.finishCommand();
			} catch (error) {
				await bot.sendMessage(chatId, `Failed to create peer: ${this.errorMessage(error)}`);
			}
			return;
		}
		if (this.params.get('awaitingPeerEmail')) {
			const peerEmail = (message.text ?? '').trim();
			if (!peerEmail) {
				await bot.sendMessage(chatId, 'Enter peer email');
				return;
			}
			this.params.delete('awaitingPeerEmail');
			this.params.set('peerEmail', peerEmail);
			this.params.set('awaitingConfigName', true);
			await bot.sendMessage(chatId, 'Enter config name (without .conf):');
			return;
		}
		if (!this.params.get('awaitingUsername')) return;
		const username = (message.text ?? '').trim();
		if (!username) {
			await bot.sendMessage(chatId, 'Enter username');
			return;
		}
		if (username === '-') {
			this.params.delete('awaitingUsername');
			this.params.set('awaitingPeerEmail', true);
			await bot.sendMessage(chatId, 'Enter peer email for server-to-server peer:');
			return;
		}
		try {
			const users = await this.usersClient.list({ username });
			const user = (users ?? []).find(item => item.username.toLowerCase() === username.toLowerCase());
			if (!user) {
				await bot.sendMessage(chatId, `User ${username} not found. Enter existing username:`);
				return;
			}
			this.params.set('userId', user.id);
			this.params.delete('awaitingUsername');
			this.params.set('awaitingConfigName', true);
			await bot.sendMessage(chatId, 'Enter config name (without .conf):');
		} catch (error) {
			await bot.sendMessage(chatId, `Failed to find user: ${this.errorMessage(error)}`);
		}
	}

	private async showInbounds(chatId: number) {
		this.reset();
		const inbounds = await this.client.getInbounds();
		if (!inbounds.length) {
			await bot.sendMessage(chatId, 'No WireGuard inbounds found');
			globalHandler.finishCommand();
			return;
		}
		this.params.set('inbounds', inbounds);
		await bot.sendMessage(chatId, 'Select inbound:', {
			reply_markup: {
				inline_keyboard: getInboundButtons(inbounds.map(inbound => this.inboundLabel(inbound))),
			},
		});
	}

	private async selectInbound(chatId: number, context: RemnawavePeersContext) {
		const inbounds = this.params.get('inbounds') as RemnawavePeerInbound[] | undefined;
		const inbound = inbounds?.[context.i ?? -1];
		if (!inbound) {
			await bot.sendMessage(chatId, 'Selection expired, run /rwpeers again');
			this.reset();
			globalHandler.finishCommand();
			return;
		}
		this.params.set('inbound', inbound);
		this.params.set('awaitingUsername', true);
		await bot.sendMessage(chatId, 'Enter Tesseract user username or "-" for server-to-server peer:');
	}

	private async list(chatId: number) {
		await this.listPeers(chatId, await this.client.list());
	}

	private async listByUser(chatId: number, userId?: number) {
		if (!userId) {
			await bot.sendMessage(chatId, 'User not found');
			globalHandler.finishCommand();
			return;
		}
		await this.listPeers(chatId, await this.client.listByUser(userId));
	}

	private async listPeers(chatId: number, peers: RemnawavePeerView[]) {
		this.params.set('peers', peers);
		if (!peers.length) {
			await bot.sendMessage(chatId, 'No Remnawave peers yet');
			globalHandler.finishCommand();
			return;
		}
		for (const [index, peer] of peers.entries()) {
			await bot.sendMessage(
				chatId,
				`User: ${peer.user?.username ?? '—'} (id ${peer.userId ?? '—'})\nPeer email: ${peer.peerEmail}\nInbound: ${peer.inboundTag}`,
				{ reply_markup: { inline_keyboard: [getPeerButtons(index)] } },
			);
		}
		globalHandler.finishCommand();
	}

	private async download(chatId: number, context: RemnawavePeersContext) {
		const peer = this.getPeerByIndex(context.i);
		if (!peer) {
			await bot.sendMessage(chatId, 'Peer list expired, open /rwpeers again');
			globalHandler.finishCommand();
			return;
		}
		const result = await this.client.getConfig(peer.id);
		await bot.sendDocument(
			chatId,
			Buffer.from(result.config, 'utf8'),
			{},
			{ filename: result.filename, contentType: 'text/plain' },
		);
		globalHandler.finishCommand();
	}

	private async deletePrompt(chatId: number, context: RemnawavePeersContext) {
		const peer = this.getPeerByIndex(context.i);
		if (!peer) {
			await bot.sendMessage(chatId, 'Peer list expired, open /rwpeers again');
			globalHandler.finishCommand();
			return;
		}
		await bot.sendMessage(chatId, `Delete peer ${peer.peerEmail} from ${peer.inboundTag}?`, {
			reply_markup: { inline_keyboard: getConfirmDeleteButtons(context.i ?? 0) },
		});
		globalHandler.finishCommand();
	}

	private async confirmDelete(chatId: number, context: RemnawavePeersContext) {
		const peer = this.getPeerByIndex(context.i);
		if (!peer) {
			await bot.sendMessage(chatId, 'Peer list expired, open /rwpeers again');
			globalHandler.finishCommand();
			return;
		}
		if (context.a !== 1) {
			await bot.sendMessage(chatId, 'Deletion cancelled');
			globalHandler.finishCommand();
			return;
		}
		const removed = await this.client.remove(peer.id);
		const peers = (this.params.get('peers') as RemnawavePeerView[]) ?? [];
		peers.splice(context.i ?? 0, 1);
		await bot.sendMessage(chatId, `Peer ${removed.peerEmail} deleted`);
		globalHandler.finishCommand();
	}

	private inboundLabel(inbound: RemnawavePeerInbound): string {
		const countries = inbound.countries.join(', ');
		const flag = inbound.countries.map(code => this.flag(code)).join('');
		return `${flag} ${inbound.profileName} / ${inbound.inboundTag} :${inbound.port ?? '?'}${countries ? ` [${countries}]` : ''}`.slice(
			0,
			60,
		);
	}

	private flag(countryCode: string): string {
		if (!/^[a-zA-Z]{2}$/.test(countryCode)) return '';
		return String.fromCodePoint(
			...countryCode
				.toUpperCase()
				.split('')
				.map(char => 0x1f1e6 + char.charCodeAt(0) - 65),
		);
	}

	private getPeerByIndex(index?: number) {
		const peers = this.params.get('peers') as RemnawavePeerView[] | undefined;
		return peers?.[index ?? -1];
	}

	private errorMessage(error: unknown): string {
		return error instanceof Error ? error.message : String(error);
	}

	private reset() {
		this.params.clear();
	}
}
