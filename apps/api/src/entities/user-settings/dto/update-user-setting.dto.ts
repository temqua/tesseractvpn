import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class UpdateUserSettingDto {
  @ApiProperty({ example: 'true' })
  @IsString()
  value: string;
}
