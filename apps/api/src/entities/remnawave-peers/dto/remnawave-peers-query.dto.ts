import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { BaseListDto } from '../../../dto/base-dto';
import { OrderDirection } from '../../../enums';

export class RemnawavePeersQueryDto extends BaseListDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  inboundTag?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  peerEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional({ enum: ['inboundTag', 'peerEmail', 'id', 'createdAt'] })
  @IsOptional()
  @IsIn(['inboundTag', 'peerEmail', 'id', 'createdAt'])
  orderBy?: 'inboundTag' | 'peerEmail' | 'id' | 'createdAt';

  @ApiPropertyOptional({ enum: OrderDirection })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  orderDirection?: 'asc' | 'desc';
}
