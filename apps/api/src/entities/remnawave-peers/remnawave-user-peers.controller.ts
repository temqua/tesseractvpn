import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RemnawavePeersService } from './remnawave-peers.service';

@ApiTags('keys/remnawave/peers')
@ApiBearerAuth()
@Controller('users/:userId/remnawave-peers')
export class RemnawaveUserPeersController {
  constructor(private readonly service: RemnawavePeersService) {}

  @Get()
  @ApiOperation({ summary: 'WireGuard-пиры пользователя в Remnawave' })
  async listByUser(@Param('userId', ParseIntPipe) userId: number) {
    return await this.service.listByUser(userId);
  }
}
