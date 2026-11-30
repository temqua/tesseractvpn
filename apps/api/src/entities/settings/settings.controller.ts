import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../guards/admin.guard';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Получить настройки приложения' })
  async findAll() {
    return await this.settingsService.findAll();
  }

  @Patch(':key')
  @ApiOperation({ summary: 'Обновить значение настройки' })
  async update(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    return await this.settingsService.setValue(key, dto.value, dto.type);
  }
}
