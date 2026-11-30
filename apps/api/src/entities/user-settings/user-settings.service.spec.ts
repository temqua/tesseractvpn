import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SettingType } from '@prisma/client';
import { DatabaseModule } from '../../database.module';
import { SettingsRepository } from '../settings/settings.repository';
import { SettingsService } from '../settings/settings.service';
import { UserSettingsRepository } from './user-settings.repository';
import { UserSettingsService } from './user-settings.service';

describe('UserSettingsService', () => {
  const key = 'yookassaEnabled';
  let service: UserSettingsService;
  let repository: UserSettingsRepository;
  let settingsService: SettingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [
        UserSettingsService,
        UserSettingsRepository,
        SettingsService,
        SettingsRepository,
      ],
    }).compile();

    service = module.get<UserSettingsService>(UserSettingsService);
    repository = module.get<UserSettingsRepository>(UserSettingsRepository);
    settingsService = module.get<SettingsService>(SettingsService);
  });

  it('uses the global value when the user has no override', async () => {
    jest.spyOn(repository, 'findByUserAndKey').mockResolvedValue(null);
    jest.spyOn(settingsService, 'getValue').mockResolvedValue('true');

    await expect(service.getValue(12, key)).resolves.toBe('true');
  });

  it('uses the user value when an override exists', async () => {
    jest.spyOn(repository, 'findByUserAndKey').mockResolvedValue({
      userId: 12,
      key,
      value: 'false',
      type: SettingType.BOOLEAN,
      updatedAt: new Date(),
    });
    const globalSetting = jest.spyOn(settingsService, 'getValue');

    await expect(service.getValue(12, key)).resolves.toBe('false');
    expect(globalSetting).not.toHaveBeenCalled();
  });

  it('rejects overrides for unknown users', async () => {
    jest.spyOn(repository, 'userExists').mockResolvedValue(false);
    const setValue = jest.spyOn(repository, 'setValue');

    await expect(service.setValue(12, key, 'true')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(setValue).not.toHaveBeenCalled();
  });

  it('clears a user override to restore the global value', async () => {
    jest.spyOn(repository, 'userExists').mockResolvedValue(true);
    jest.spyOn(repository, 'clear').mockResolvedValue({ count: 1 });

    await expect(service.clearValue(12, key)).resolves.toEqual({
      userId: 12,
      key,
      value: null,
    });
    expect(repository.clear).toHaveBeenCalledWith(12, key);
  });
});
