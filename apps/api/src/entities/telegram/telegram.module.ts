import { Module } from '@nestjs/common';
import { TelegramJobsService } from './telegram.jobs.service';
import { TelegramBotService } from './telegram.bot.service';
import { TelegramPaymentsService } from './telegram.payments.service';

@Module({
  providers: [TelegramJobsService, TelegramBotService, TelegramPaymentsService],
  exports: [TelegramJobsService, TelegramBotService, TelegramPaymentsService],
})
export class TelegramModule {}
