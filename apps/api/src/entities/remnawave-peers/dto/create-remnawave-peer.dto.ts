import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateRemnawavePeerDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({
    example: 'server.example.com',
    description: 'Required when userId is not set (server-to-server peer)',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  peerEmail?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  inboundTag: string;

  @ApiProperty({ example: 'iphone' })
  @IsString()
  @IsNotEmpty()
  configName: string;
}
