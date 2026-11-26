import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from '../users.service';
import { CreateUsersActionDto } from './dto/create-users-action.dto';
import { UpdateUsersActionDto } from './dto/update-users-action.dto';
import { UserExistsPipe } from '../user-exists-pipe';
import { UsersActionsService } from './users-actions.service';
import { UserAction } from './entities/user-action.entity';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users/:userId/actions')
export class UsersActionsController {
  constructor(
    private readonly usersActionsService: UsersActionsService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Создать действие пользователя' })
  @ApiOkResponse({ type: UserAction })
  async create(
    @Param('userId', UserExistsPipe) userId: string,
    @Body() createUsersActionDto: CreateUsersActionDto,
  ) {
    return await this.usersActionsService.create(
      Number(userId),
      createUsersActionDto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Действия пользователя' })
  @ApiOkResponse({ type: UserAction, isArray: true })
  async getAllByUserId(@Param('userId', UserExistsPipe) userId: string) {
    return await this.usersActionsService.getAllByUserId(Number(userId));
  }

  @Get(':actionId')
  @ApiOperation({ summary: 'Действие пользователя по id' })
  @ApiOkResponse({ type: UserAction })
  async findOne(
    @Param('userId', UserExistsPipe) userId: string,
    @Param('actionId') actionId: string,
  ) {
    return await this.usersActionsService.findOne(
      Number(userId),
      Number(actionId),
    );
  }

  @Patch(':actionId')
  @ApiOperation({ summary: 'Обновить действие пользователя' })
  @ApiOkResponse({ type: UserAction })
  async update(
    @Param('userId', UserExistsPipe) userId: string,
    @Param('actionId') actionId: string,
    @Body() updateUsersActionDto: UpdateUsersActionDto,
  ) {
    return await this.usersActionsService.update(
      Number(userId),
      Number(actionId),
      updateUsersActionDto,
    );
  }

  @Delete(':actionId')
  @ApiOperation({ summary: 'Удалить действие пользователя' })
  async remove(
    @Param('userId', UserExistsPipe) userId: string,
    @Param('actionId') actionId: string,
  ) {
    return await this.usersActionsService.remove(
      Number(userId),
      Number(actionId),
    );
  }
}
