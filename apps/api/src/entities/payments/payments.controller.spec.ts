import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { DatabaseModule } from '../../database.module';
import { PaymentsRepository } from './payments.repository';
import { UsersModule } from '../users/users.module';
import { PlansModule } from '../plans/plans.module';
import { TelegramModule } from '../telegram/telegram.module';
import { NalogModule } from '../nalog/nalog.module';
import { RemnawaveModule } from '../remnawave/remnawave.module';
import { YookassaClient } from './yookassa.client';
import { UserSettingsModule } from '../user-settings/user-settings.module';

describe('PaymentsController', () => {
  let controller: PaymentsController;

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
      controllers: [PaymentsController],
      providers: [PaymentsService, PaymentsRepository, YookassaClient],
    }).compile();

    controller = module.get<PaymentsController>(PaymentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
