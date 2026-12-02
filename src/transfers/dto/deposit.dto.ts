import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsPositive, IsString, IsUUID, MaxLength } from 'class-validator';

export class DepositDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsUUID()
  accountId: string;

  @ApiProperty({ example: 10000, description: 'Monto en centavos (ej: 10000 = $100.00)' })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiPropertyOptional({ example: 'Depósito inicial' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}