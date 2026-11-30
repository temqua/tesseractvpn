import { Module } from '@nestjs/common';
import { SettingsController } from './settings.controller';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';
import { AdminGuard } from '../../guards/admin.guard';

@Module({
  controllers: [SettingsController],
  providers: [SettingsService, SettingsRepository, AdminGuard],
  exports: [SettingsService],
})
export class SettingsModule {}
