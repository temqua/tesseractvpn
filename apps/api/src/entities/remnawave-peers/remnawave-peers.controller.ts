import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CreateRemnawavePeerDto } from './dto/create-remnawave-peer.dto';
import { RemnawavePeersService } from './remnawave-peers.service';

@ApiTags('keys/remnawave/peers')
@ApiBearerAuth()
@Controller('keys/remnawave/peers')
export class RemnawavePeersController {
  constructor(private readonly service: RemnawavePeersService) {}

  @Get('inbounds')
  @ApiOperation({ summary: 'Получить WireGuard inbounds Remnawave' })
  async getInbounds() {
    return await this.service.getInbounds();
  }

  @Get()
  @ApiOperation({ summary: 'Список WireGuard peers Remnawave' })
  @ApiOkResponse({ isArray: true })
  async list() {
    return await this.service.list();
  }

  @Post()
  @ApiOperation({ summary: 'Создать WireGuard peer и получить .conf' })
  async create(@Body() dto: CreateRemnawavePeerDto) {
    return await this.service.create(dto);
  }

  @Get(':id/config')
  @ApiOperation({ summary: 'Сформировать .conf для существующего peer' })
  async getConfig(@Param('id', ParseUUIDPipe) id: string) {
    return await this.service.getConfig(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Удалить WireGuard peer из профиля Remnawave' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return await this.service.remove(id);
  }
}
