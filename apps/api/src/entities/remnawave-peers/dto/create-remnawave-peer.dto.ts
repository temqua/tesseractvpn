import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class CreateRemnawavePeerDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  userId: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  inboundUuid: string;

  @ApiProperty({ example: 'iphone' })
  @IsString()
  @IsNotEmpty()
  configName: string;
}
