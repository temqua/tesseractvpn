import { Injectable } from '@nestjs/common';
import { Prisma, SettingType } from '@prisma/client';
import { DatabaseService } from '../../database.service';
import { UserSettingsListDto } from './dto/user-settings-list.dto';

@Injectable()
export class UserSettingsRepository {
  constructor(private databaseService: DatabaseService) {}

  async findAll(dto: UserSettingsListDto) {
    const where: Prisma.UserWhereInput =
      dto.userId !== undefined ? { id: dto.userId } : {};

    if (dto.key) {
      const overriddenWhere: Prisma.UserWhereInput = {
        ...where,
        settings: { some: { key: dto.key } },
      };
      const withoutOverrideWhere: Prisma.UserWhereInput = {
        AND: [where, { settings: { none: { key: dto.key } } }],
      };
      const [count, overriddenCount] = await Promise.all([
        this.databaseService.client.user.count({ where }),
        this.databaseService.client.user.count({ where: overriddenWhere }),
      ]);
      const skip = dto.skip ?? 0;
      const take = dto.take ?? Math.max(0, count - skip);
      const overriddenTake =
        skip < overriddenCount ? Math.min(take, overriddenCount - skip) : 0;
      const regularSkip = Math.max(0, skip - overriddenCount);
      const regularTake = take - overriddenTake;
      const select = {
        id: true,
        settings: {
          where: { key: dto.key },
          select: { key: true, value: true, type: true },
        },
      } satisfies Prisma.UserSelect;

      const [overriddenUsers, regularUsers] = await Promise.all([
        overriddenTake > 0
          ? this.databaseService.client.user.findMany({
              where: overriddenWhere,
              skip,
              take: overriddenTake,
              orderBy: { id: 'asc' },
              select,
            })
          : Promise.resolve([]),
        regularTake > 0
          ? this.databaseService.client.user.findMany({
              where: withoutOverrideWhere,
              skip: regularSkip,
              take: regularTake,
              orderBy: { id: 'asc' },
              select,
            })
          : Promise.resolve([]),
      ]);

      return { data: [...overriddenUsers, ...regularUsers], count };
    }

    const [users, count] = await this.databaseService.client.$transaction([
      this.databaseService.client.user.findMany({
        where,
        skip: dto.skip,
        take: dto.take,
        orderBy: [{ settings: { _count: 'desc' } }, { id: 'asc' }],
        select: {
          id: true,
          settings: {
            select: { key: true, value: true, type: true },
          },
        },
      }),
      this.databaseService.client.user.count({ where }),
    ]);
    return { data: users, count };
  }

  async findByUserAndKey(userId: number, key: string) {
    return await this.databaseService.client.userSetting.findUnique({
      where: { userId_key: { userId, key } },
    });
  }

  async userExists(userId: number) {
    return Boolean(
      await this.databaseService.client.user.findUnique({
        where: { id: userId },
        select: { id: true },
      }),
    );
  }

  async setValue(
    userId: number,
    key: string,
    value: string,
    type: SettingType,
  ) {
    return await this.databaseService.client.userSetting.upsert({
      where: { userId_key: { userId, key } },
      create: { userId, key, value, type },
      update: { value, type },
    });
  }

  async clear(userId: number, key: string) {
    return await this.databaseService.client.userSetting.deleteMany({
      where: { userId, key },
    });
  }
}
