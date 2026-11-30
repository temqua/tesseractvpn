import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../../guards/admin.guard';
import { UserSettingsListDto } from './dto/user-settings-list.dto';
import { UpdateUserSettingDto } from './dto/update-user-setting.dto';
import { UserSettingsService } from './user-settings.service';

@ApiTags('user-settings')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/user-settings')
export class UserSettingsController {
  constructor(private readonly userSettingsService: UserSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Настройки пользователей' })
  async findAll(@Query() dto: UserSettingsListDto) {
    return await this.userSettingsService.findAll(dto);
  }

  @Patch(':userId/:key')
  @ApiOperation({ summary: 'Установить значение пользовательской настройки' })
  async update(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('key') key: string,
    @Body() dto: UpdateUserSettingDto,
  ) {
    return await this.userSettingsService.setValue(userId, key, dto.value);
  }

  @Delete(':userId/:key')
  @ApiOperation({ summary: 'Удалить пользовательское переопределение' })
  async clear(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('key') key: string,
  ) {
    return await this.userSettingsService.clearValue(userId, key);
  }
}
