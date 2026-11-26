import { Injectable } from '@nestjs/common';
import { CreateUsersActionDto } from './dto/create-users-action.dto';
import { UpdateUsersActionDto } from './dto/update-users-action.dto';
import { UsersActionsQueryDto } from './dto/users-actions-query.dto';
import { UsersActionsRepository } from './users-actions.repository';

@Injectable()
export class UsersActionsService {
  constructor(private repository: UsersActionsRepository) {}
  async create(userId: number, createUsersActionDto: CreateUsersActionDto) {
    return await this.repository.create(userId, createUsersActionDto);
  }

  async getAllByUserId(userId: number) {
    return await this.repository.getAllByUserId(userId);
  }

  async findAll(dto?: UsersActionsQueryDto) {
    return await this.repository.findAll(dto);
  }

  async findOne(userId: number, actionId: number) {
    return await this.repository.getById(userId, actionId);
  }

  async update(userId: number, actionId: number, dto: UpdateUsersActionDto) {
    return await this.repository.update(userId, actionId, dto);
  }

  async remove(userId: number, actionId: number) {
    return await this.repository.remove(userId, actionId);
  }
}
