import { ApiProperty } from '@nestjs/swagger';
import { SettingType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateSettingDto {
  @ApiProperty({ example: 'true' })
  @IsString()
  value: string;

  @ApiProperty({
    enum: SettingType,
    required: false,
    default: SettingType.STRING,
  })
  @IsOptional()
  @IsEnum(SettingType)
  type?: SettingType;
}
