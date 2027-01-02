import TelegramBot, { Message, User } from 'node-telegram-bot-api';
import { ICommandHandler } from '../../contracts';
import { RemnawavePeersService } from './remnawave-peers.service';
import { RemnawavePeersContext } from './remnawave-peers.types';

class RemnawavePeersCommandsHandler implements ICommandHandler {
	constructor(private service: RemnawavePeersService = new RemnawavePeersService()) {}

	async handle(context: RemnawavePeersContext, message: Message, event: User) {
		await this.service.handleMessage(message);
	}

	async handleQuery(context: RemnawavePeersContext, query: TelegramBot.CallbackQuery) {
		await this.service.handle(context, query.message);
	}
}

export const remnawavePeersCommandsHandler = new RemnawavePeersCommandsHandler();
