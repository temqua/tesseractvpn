import { endOfDay, parse, startOfDay } from 'date-fns';
import { DatabaseService } from '../../../database.service';
import { OrderDirection } from '../../../enums';
import {
  OrderByUserActionsField,
  UsersActionsQueryDto,
} from './dto/users-actions-query.dto';
import { UsersActionsRepository } from './users-actions.repository';

interface IFindManyParams {
  where: Record<string, unknown>;
  orderBy: Record<string, unknown>;
  skip?: number;
  take?: number;
  include: Record<string, unknown>;
}

describe('UsersActionsRepository', () => {
  let repository: UsersActionsRepository;
  let findMany: jest.Mock<Promise<unknown>, [IFindManyParams]>;
  let count: jest.Mock<Promise<number>, [{ where: Record<string, unknown> }]>;
  let transaction: jest.Mock;

  beforeEach(() => {
    findMany = jest
      .fn<Promise<unknown>, [IFindManyParams]>()
      .mockResolvedValue([]);
    count = jest
      .fn<Promise<number>, [{ where: Record<string, unknown> }]>()
      .mockResolvedValue(0);
    transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );

    const databaseService = {
      client: {
        userAction: {
          findMany,
          count,
        },
        $transaction: transaction,
      },
    } as unknown as DatabaseService;

    repository = new UsersActionsRepository(databaseService);
  });

  const getFindManyParams = () => findMany.mock.calls[0][0];

  it('should return paginated actions with users and default ordering', async () => {
    const actions = [
      {
        id: 1,
        userId: 2,
        command: '/start',
        action: 'start',
        createdAt: new Date(),
        user: { id: 2, username: 'john' },
      },
    ];
    findMany.mockResolvedValue(actions);
    count.mockResolvedValue(1);

    const result = await repository.findAll({
      skip: 10,
      take: 5,
    });

    expect(result).toEqual({ data: actions, count: 1 });
    expect(findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 5,
      where: {},
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    expect(count).toHaveBeenCalledWith({ where: {} });
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('should filter actions by id, userId, command, action and username', async () => {
    const query: UsersActionsQueryDto = {
      id: 1,
      userId: 2,
      command: 'start',
      action: 'pay',
      username: 'john',
    };

    await repository.findAll(query);

    expect(getFindManyParams().where).toEqual({
      id: 1,
      userId: 2,
      command: { contains: 'start', mode: 'insensitive' },
      action: { contains: 'pay', mode: 'insensitive' },
      user: {
        username: { contains: 'john', mode: 'insensitive' },
      },
    });
    expect(count).toHaveBeenCalledWith({
      where: getFindManyParams().where,
    });
  });

  it('should filter actions by createdAt range', async () => {
    const query: UsersActionsQueryDto = {
      from: '2026-11-01',
      to: '2026-11-30',
    };

    await repository.findAll(query);

    expect(getFindManyParams().where).toEqual({
      createdAt: {
        gte: startOfDay(parse(query.from as string, 'yyyy-MM-dd', new Date())),
        lte: endOfDay(parse(query.to as string, 'yyyy-MM-dd', new Date())),
      },
    });
  });

  it('should ignore an incomplete createdAt range', async () => {
    await repository.findAll({ from: '2026-11-01' });

    expect(getFindManyParams().where).toEqual({});
  });

  it('should use the requested ordering', async () => {
    await repository.findAll({
      orderBy: OrderByUserActionsField.UserId,
      orderDirection: OrderDirection.DESCENDING,
    });

    expect(getFindManyParams().orderBy).toEqual({ userId: 'desc' });
  });

  it('should fall back to default ordering when direction is missing', async () => {
    await repository.findAll({
      orderBy: OrderByUserActionsField.Command,
    });

    expect(getFindManyParams().orderBy).toEqual({ createdAt: 'desc' });
  });
});
