import { Injectable, Logger } from '@nestjs/common';
import env from '../../env';
import { TelegramClient } from './telegram.client';
import {
  ChatId,
  EditMessageTextOptions,
  InlineKeyboardMarkup,
  ParseMode,
  SendMessageBody,
} from './telegram.definitions';

@Injectable()
export class TelegramBotService {
  private readonly logger = new Logger(TelegramBotService.name);
  private readonly client = new TelegramClient(env.BOT_TOKEN);
  private readonly chatId = env.ADMIN_TG_USER_ID;
  async sendMessage(
    text: string,
    body?: Partial<SendMessageBody>,
  ): Promise<boolean> {
    let sent = false;
    const sendMessageBody: SendMessageBody = {
      text,
      chat_id: this.chatId,
      ...body,
    };
    try {
      const response = await this.client.sendMessage(sendMessageBody);
      if (!response.ok) {
        this.logger.error(
          `Error while sending telegram message ${sendMessageBody.text}: ${response.status} ${response.statusText}`,
        );
        const isJson = response.headers
          .get('Content-Type')
          ?.includes('application/json');
        if (response.body && isJson) {
          const parsed = await response.text();
          this.logger.error(parsed);
        }
      }
      sent = response.ok;
    } catch (err) {
      this.logger.error(
        `Failed to send to telegram message ${sendMessageBody.text}. ${err}`,
      );
    }
    return sent;
  }

  async editMessageText(
    chatId: ChatId,
    messageId: number,
    text: string,
    replyMarkup?: InlineKeyboardMarkup,
    parseMode?: ParseMode,
  ): Promise<boolean> {
    try {
      const body: EditMessageTextOptions = {
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: parseMode,
        reply_markup: replyMarkup,
      };
      const response = await this.client.editMessageText(body);
      if (!response.ok) {
        this.logger.error(
          `Error while editing telegram message ${messageId}: ${response.status} ${response.statusText}`,
        );
        const isJson = response.headers
          .get('Content-Type')
          ?.includes('application/json');
        if (response.body && isJson) {
          const parsed = await response.text();
          this.logger.error(parsed);
        }
      }
      return response.ok;
    } catch (err) {
      this.logger.error(`Failed to edit telegram message ${messageId}. ${err}`);
      return false;
    }
  }
}
