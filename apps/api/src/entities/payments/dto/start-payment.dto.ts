import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

export class StartPaymentDto {
  @ApiProperty({ example: 37 })
  @IsInt()
  @IsPositive()
  userId: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsPositive()
  planId: number;

  @ApiProperty({ example: 123 })
  @IsInt()
  @IsPositive()
  messageId: number;
}
