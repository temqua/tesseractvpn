import { InlineKeyboardButton } from 'node-telegram-bot-api';
import { CmdCode, CommandScope, RemnawavePeerCommand } from '../../enums';
import { RemnawavePeersContext } from './remnawave-peers.types';

function callback(context: RemnawavePeersContext, processing = false) {
	return JSON.stringify({
		[CmdCode.Scope]: CommandScope.RemnawavePeers,
		[CmdCode.Context]: context,
		...(processing ? { [CmdCode.Processing]: 1 } : {}),
	});
}

export function getRemnawavePeersMenuButtons(): InlineKeyboardButton[][] {
	return [
		[
			{
				text: 'Create peer',
				callback_data: callback({ [CmdCode.Command]: RemnawavePeerCommand.Create }),
			},
			{
				text: 'Peers',
				callback_data: callback({ [CmdCode.Command]: RemnawavePeerCommand.List }),
			},
		],
	];
}

export function getMainRemnawavePeersButton(): InlineKeyboardButton[] {
	return [
		{
			text: 'Remnawave Peers',
			callback_data: callback({ [CmdCode.Command]: RemnawavePeerCommand.Create }),
		},
	];
}

export function getInboundButtons(labels: string[]): InlineKeyboardButton[][] {
	return labels.map((text, index) => [
		{
			text,
			callback_data: callback({
				[CmdCode.Command]: RemnawavePeerCommand.SelectInbound,
				i: index,
			}),
		},
	]);
}

export function getPeerButtons(index: number): InlineKeyboardButton[] {
	return [
		{
			text: 'Download .conf',
			callback_data: callback({
				[CmdCode.Command]: RemnawavePeerCommand.Download,
				i: index,
			}),
		},
		{
			text: 'Delete',
			callback_data: callback({
				[CmdCode.Command]: RemnawavePeerCommand.Delete,
				i: index,
			}),
		},
	];
}

export function getConfirmDeleteButtons(index: number): InlineKeyboardButton[][] {
	return [
		[
			{
				text: 'Delete',
				callback_data: callback({
					[CmdCode.Command]: RemnawavePeerCommand.ConfirmDelete,
					i: index,
					a: 1,
				}),
			},
			{
				text: 'Cancel',
				callback_data: callback({
					[CmdCode.Command]: RemnawavePeerCommand.ConfirmDelete,
					i: index,
					a: 0,
				}),
			},
		],
	];
}
