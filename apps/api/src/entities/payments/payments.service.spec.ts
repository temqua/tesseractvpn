import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from './payments.service';
import { PaymentsRepository } from './payments.repository';
import { DatabaseModule } from '../../database.module';
import { UsersModule } from '../users/users.module';
import { PlansModule } from '../plans/plans.module';
import { TelegramModule } from '../telegram/telegram.module';
import { NalogModule } from '../nalog/nalog.module';
import { RemnawaveModule } from '../remnawave/remnawave.module';
import { YookassaClient } from './yookassa.client';
import { UserSettingsModule } from '../user-settings/user-settings.module';

describe('PaymentsService', () => {
  let service: PaymentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        UsersModule,
        PlansModule,
        DatabaseModule,
        TelegramModule,
        NalogModule,
        RemnawaveModule,
        UserSettingsModule,
      ],
      providers: [PaymentsService, PaymentsRepository, YookassaClient],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
