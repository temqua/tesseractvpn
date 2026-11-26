import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  OrderByUserActionsField,
  UsersActionsQueryDto,
} from './users-actions-query.dto';

describe('UsersActionsQueryDto', () => {
  it('should transform numeric query params', async () => {
    const dto = plainToInstance(UsersActionsQueryDto, {
      id: '1',
      userId: '2',
      skip: '10',
      take: '25',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.id).toBe(1);
    expect(dto.userId).toBe(2);
    expect(dto.skip).toBe(10);
    expect(dto.take).toBe(25);
  });

  it('should accept a valid orderBy value', async () => {
    const dto = plainToInstance(UsersActionsQueryDto, {
      orderBy: OrderByUserActionsField.CreatedAt,
      orderDirection: 'desc',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('should reject an unknown orderBy value', async () => {
    const dto = plainToInstance(UsersActionsQueryDto, {
      orderBy: 'unknown',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'orderBy')).toBe(true);
  });

  it('should reject a negative take value', async () => {
    const dto = plainToInstance(UsersActionsQueryDto, {
      take: '-1',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'take')).toBe(true);
  });
});
