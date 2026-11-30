import { BadRequestException, Injectable } from '@nestjs/common';
import { SettingType } from '@prisma/client';
import { SettingsRepository } from './settings.repository';

@Injectable()
export class SettingsService {
  constructor(private repository: SettingsRepository) {}

  async findAll() {
    return await this.repository.findAll();
  }

  async getValue(key: string) {
    const setting = await this.repository.findByKey(key);
    return setting?.value ?? null;
  }

  async getSetting(key: string) {
    return await this.repository.findByKey(key);
  }

  async setValue(key: string, value: string, type?: SettingType) {
    const setting = await this.repository.findByKey(key);
    const resolvedType = type ?? setting?.type ?? SettingType.STRING;
    this.validateValue(value, resolvedType);
    return await this.repository.setSetting(key, value, resolvedType);
  }

  validateValue(value: string, type: SettingType) {
    if (
      type === SettingType.NUMBER &&
      (!value.trim() || !Number.isFinite(Number(value)))
    ) {
      throw new BadRequestException('Setting value must be a number');
    }
    if (type === SettingType.BOOLEAN && value !== 'true' && value !== 'false') {
      throw new BadRequestException('Setting value must be true or false');
    }
  }
}
