import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreateAccountDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsString()
  @MaxLength(120)
  ownerName: string;

  @ApiPropertyOptional({ example: 'ARS', default: 'ARS' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}