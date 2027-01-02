import type { Message } from 'node-telegram-bot-api';
import bot from '../bot';
import { getRemnawavePeersMenuButtons } from '../entities/remnawave-peers/remnawave-peers.buttons';
import { isAdmin } from '../utils';

export const remnawavePeersCommandsList = {
	menu: {
		regexp: /\/rwpeers$/,
		docs: '/rwpeers — Remnawave Peers menu',
	},
};

export const remnawavePeersHelpMessage = Object.values(remnawavePeersCommandsList)
	.map(command => command.docs)
	.join('\n');

bot.onText(remnawavePeersCommandsList.menu.regexp, async (msg: Message) => {
	if (!isAdmin(msg)) {
		return;
	}
	await bot.sendMessage(msg.chat.id, 'Remnawave Peers', {
		reply_markup: {
			inline_keyboard: getRemnawavePeersMenuButtons(),
		},
	});
});
