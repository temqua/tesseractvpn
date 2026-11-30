import { Injectable, NotFoundException } from '@nestjs/common';
import { SettingType } from '@prisma/client';
import { SettingsService } from '../settings/settings.service';
import { UserSettingsListDto } from './dto/user-settings-list.dto';
import { UserSettingsRepository } from './user-settings.repository';

@Injectable()
export class UserSettingsService {
  constructor(
    private repository: UserSettingsRepository,
    private settingsService: SettingsService,
  ) {}

  async findAll(dto: UserSettingsListDto) {
    const [result, globalValue] = await Promise.all([
      this.repository.findAll(dto),
      dto.key
        ? this.settingsService.getSetting(dto.key)
        : Promise.resolve(null),
    ]);
    return {
      ...result,
      key: dto.key ?? null,
      globalValue: globalValue?.value ?? null,
      type: globalValue?.type ?? null,
      data: result.data.map(({ id, settings }) => {
        if (!dto.key) {
          return { userId: id, settings };
        }
        const setting = settings[0];
        const value = setting?.value ?? null;
        return {
          userId: id,
          settingValue: value,
          effectiveValue: value ?? globalValue?.value ?? null,
          type: setting?.type ?? globalValue?.type ?? SettingType.STRING,
        };
      }),
    };
  }

  async getValue(userId: number, key: string) {
    const setting = await this.repository.findByUserAndKey(userId, key);
    return setting?.value ?? (await this.settingsService.getValue(key));
  }

  async setValue(userId: number, key: string, value: string) {
    await this.ensureUserExists(userId);
    const type =
      (await this.settingsService.getSetting(key))?.type ?? SettingType.STRING;
    this.settingsService.validateValue(value, type);
    return await this.repository.setValue(userId, key, value, type);
  }

  async clearValue(userId: number, key: string) {
    await this.ensureUserExists(userId);
    await this.repository.clear(userId, key);
    return { userId, key, value: null };
  }

  private async ensureUserExists(userId: number) {
    if (!(await this.repository.userExists(userId))) {
      throw new NotFoundException(`User with id ${userId} not found`);
    }
  }
}
