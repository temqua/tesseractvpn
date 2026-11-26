import { Test, TestingModule } from '@nestjs/testing';
import { UsersActionsListController } from './users-actions-list.controller';
import { UsersActionsQueryDto } from './dto/users-actions-query.dto';
import { UsersActionsService } from './users-actions.service';

describe('UsersActionsListController', () => {
  let controller: UsersActionsListController;
  const usersActionsService = {
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersActionsListController],
      providers: [
        {
          provide: UsersActionsService,
          useValue: usersActionsService,
        },
      ],
    }).compile();

    controller = module.get<UsersActionsListController>(
      UsersActionsListController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return paginated users actions', async () => {
    const query: UsersActionsQueryDto = {
      userId: 1,
      skip: 0,
      take: 25,
    };
    const response = {
      data: [
        {
          id: 1,
          userId: 1,
          command: '/start',
          action: 'start',
          createdAt: new Date(),
          user: { id: 1, username: 'john' },
        },
      ],
      count: 1,
    };
    usersActionsService.findAll.mockResolvedValue(response);

    await expect(controller.findAll(query)).resolves.toBe(response);
    expect(usersActionsService.findAll).toHaveBeenCalledWith(query);
    expect(usersActionsService.findAll).toHaveBeenCalledTimes(1);
  });

  it('should pass undefined query to the service', async () => {
    const response = { data: [], count: 0 };
    usersActionsService.findAll.mockResolvedValue(response);

    await expect(controller.findAll()).resolves.toBe(response);
    expect(usersActionsService.findAll).toHaveBeenCalledWith(undefined);
  });
});
