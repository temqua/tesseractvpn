import { Test, TestingModule } from '@nestjs/testing';
import { SettingType } from '@prisma/client';
import { DatabaseModule } from '../../database.module';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  let service: SettingsService;
  let repository: SettingsRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [DatabaseModule],
      providers: [SettingsService, SettingsRepository],
    }).compile();

    service = module.get<SettingsService>(SettingsService);
    repository = module.get<SettingsRepository>(SettingsRepository);
  });

  it('returns all setting records', async () => {
    const settings = [
      { key: 'a', value: '1', type: SettingType.NUMBER, updatedAt: new Date() },
      {
        key: 'b',
        value: 'false',
        type: SettingType.BOOLEAN,
        updatedAt: new Date(),
      },
    ];
    jest.spyOn(repository, 'findAll').mockResolvedValue(settings);

    await expect(service.findAll()).resolves.toEqual(settings);
  });

  it('returns null when a setting does not exist', async () => {
    jest.spyOn(repository, 'findByKey').mockResolvedValue(null);

    await expect(service.getValue('missing')).resolves.toBeNull();
    expect(repository.findByKey).toHaveBeenCalledWith('missing');
  });

  it('returns a setting value by key', async () => {
    jest.spyOn(repository, 'findByKey').mockResolvedValue({
      key: 'someKey',
      value: 'someValue',
      type: SettingType.STRING,
      updatedAt: new Date(),
    });

    await expect(service.getValue('someKey')).resolves.toBe('someValue');
  });

  it('persists a setting by key', async () => {
    jest.spyOn(repository, 'findByKey').mockResolvedValue(null);
    jest.spyOn(repository, 'setSetting').mockResolvedValue({
      key: 'someKey',
      value: 'someValue',
      type: SettingType.STRING,
      updatedAt: new Date(),
    });

    await service.setValue('someKey', 'someValue', SettingType.STRING);

    expect(repository.setSetting).toHaveBeenCalledWith(
      'someKey',
      'someValue',
      SettingType.STRING,
    );
  });
});
