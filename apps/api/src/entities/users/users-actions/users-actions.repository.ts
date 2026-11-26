import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { endOfDay, parse, startOfDay } from 'date-fns';
import { DatabaseService } from '../../../database.service';
import { CreateUsersActionDto } from './dto/create-users-action.dto';
import { UpdateUsersActionDto } from './dto/update-users-action.dto';
import { UsersActionsQueryDto } from './dto/users-actions-query.dto';

@Injectable()
export class UsersActionsRepository {
  constructor(private databaseService: DatabaseService) {}

  async create(userId: number, dto: CreateUsersActionDto) {
    return await this.databaseService.client.userAction.create({
      data: {
        userId,
        ...dto,
      },
    });
  }

  async getById(userId: number, actionId: number) {
    return await this.databaseService.client.userAction.findUnique({
      where: {
        userId,
        id: actionId,
      },
    });
  }

  async getAllByUserId(userId: number) {
    return await this.databaseService.client.userAction.findMany({
      where: {
        userId,
      },
    });
  }

  async findAll(dto?: UsersActionsQueryDto) {
    const where: Prisma.UserActionWhereInput = {};
    if (dto?.id) {
      where.id = Number(dto.id);
    }
    if (dto?.userId) {
      where.userId = Number(dto.userId);
    }
    if (dto?.command) {
      where.command = { contains: dto.command, mode: 'insensitive' };
    }
    if (dto?.action) {
      where.action = { contains: dto.action, mode: 'insensitive' };
    }
    if (dto?.username) {
      where.user = {
        username: { contains: dto.username, mode: 'insensitive' },
      };
    }
    if (dto?.from && dto?.to) {
      where.createdAt = {
        gte: startOfDay(parse(dto.from, 'yyyy-MM-dd', new Date())),
        lte: endOfDay(parse(dto.to, 'yyyy-MM-dd', new Date())),
      };
    }

    const params = {
      skip: dto?.skip != null ? Number(dto.skip) : undefined,
      take: dto?.take != null ? Number(dto.take) : undefined,
      where,
      orderBy:
        dto?.orderBy && dto?.orderDirection
          ? {
              [dto.orderBy]: dto.orderDirection,
            }
          : { createdAt: 'desc' as Prisma.SortOrder },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    };
    const countParams = {
      where,
    };
    const [data, count] = await this.databaseService.client.$transaction([
      this.databaseService.client.userAction.findMany(params),
      this.databaseService.client.userAction.count(countParams),
    ]);
    return {
      data,
      count,
    };
  }

  async update(userId: number, actionId: number, data: UpdateUsersActionDto) {
    return await this.databaseService.client.userAction.update({
      where: {
        id: actionId,
        userId,
      },
      data,
    });
  }

  async remove(userId: number, actionId: number) {
    return await this.databaseService.client.userAction.delete({
      where: {
        userId,
        id: actionId,
      },
    });
  }
}
