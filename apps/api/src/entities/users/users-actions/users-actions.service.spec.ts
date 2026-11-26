import { Test, TestingModule } from '@nestjs/testing';
import { UsersActionsQueryDto } from './dto/users-actions-query.dto';
import { UsersActionsRepository } from './users-actions.repository';
import { UsersActionsService } from './users-actions.service';

describe('UsersActionsService', () => {
  let service: UsersActionsService;
  const usersActionsRepository = {
    create: jest.fn(),
    findAll: jest.fn(),
    getAllByUserId: jest.fn(),
    getById: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersActionsService,
        {
          provide: UsersActionsRepository,
          useValue: usersActionsRepository,
        },
      ],
    }).compile();

    service = module.get<UsersActionsService>(UsersActionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return paginated users actions from the repository', async () => {
    const query: UsersActionsQueryDto = {
      userId: 1,
      from: '2026-11-01',
      to: '2026-11-30',
      skip: 0,
      take: 25,
    };
    const response = { data: [], count: 0 };
    usersActionsRepository.findAll.mockResolvedValue(response);

    await expect(service.findAll(query)).resolves.toBe(response);
    expect(usersActionsRepository.findAll).toHaveBeenCalledWith(query);
    expect(usersActionsRepository.findAll).toHaveBeenCalledTimes(1);
  });

  it('should return users actions of a single user', async () => {
    const response = [{ id: 1, userId: 1 }];
    usersActionsRepository.getAllByUserId.mockResolvedValue(response);

    await expect(service.getAllByUserId(1)).resolves.toBe(response);
    expect(usersActionsRepository.getAllByUserId).toHaveBeenCalledWith(1);
  });
});
