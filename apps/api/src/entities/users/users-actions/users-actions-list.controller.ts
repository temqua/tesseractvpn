import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersActionsQueryDto } from './dto/users-actions-query.dto';
import { UsersActionsService } from './users-actions.service';

@ApiTags('users-actions')
@ApiBearerAuth()
@Controller('users-actions')
export class UsersActionsListController {
  constructor(private readonly usersActionsService: UsersActionsService) {}

  @Get()
  @ApiOperation({ summary: 'Список действий пользователей' })
  async findAll(@Query() query?: UsersActionsQueryDto) {
    return await this.usersActionsService.findAll(query);
  }
}
