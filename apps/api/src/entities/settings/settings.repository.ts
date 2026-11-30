import { Injectable } from '@nestjs/common';
import { SettingType } from '@prisma/client';
import { DatabaseService } from '../../database.service';

@Injectable()
export class SettingsRepository {
  constructor(private databaseService: DatabaseService) {}

  async findAll() {
    return await this.databaseService.client.setting.findMany({
      orderBy: { key: 'asc' },
    });
  }

  async findByKey(key: string) {
    return await this.databaseService.client.setting.findUnique({
      where: { key },
    });
  }

  async setSetting(key: string, value: string, type: SettingType) {
    return await this.databaseService.client.setting.upsert({
      where: { key },
      create: { key, value, type },
      update: { value, type },
    });
  }
}
