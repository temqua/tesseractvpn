import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { UserSettingsController } from './user-settings.controller';
import { UserSettingsRepository } from './user-settings.repository';
import { UserSettingsService } from './user-settings.service';
import { AdminGuard } from '../../guards/admin.guard';

@Module({
  imports: [SettingsModule],
  controllers: [UserSettingsController],
  providers: [UserSettingsService, UserSettingsRepository, AdminGuard],
  exports: [UserSettingsService],
})
export class UserSettingsModule {}
