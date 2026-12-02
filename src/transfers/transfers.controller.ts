import { BadRequestException, Body, Controller, Headers, Post } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TransfersService } from './transfers.service.js';
import { DepositDto } from './dto/deposit.dto.js';
import { TransferDto } from './dto/transfer.dto.js';
import { Transaction } from '../ledger/entities/transaction.entity.js';

@ApiTags('Transfers')
@Controller('transfers')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post('deposit')
  @ApiOperation({ summary: 'Depositar fondos en una cuenta' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Clave única de la operación' })
  deposit(
    @Body() dto: DepositDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<Transaction> {
    if (!idempotencyKey) {
      throw new BadRequestException('El header Idempotency-Key es obligatorio');
    }
    return this.transfersService.deposit(dto, idempotencyKey);
  }

  @Post()
  @ApiOperation({ summary: 'Transferir fondos de forma atómica entre dos cuentas' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Clave única de la operación' })
  transfer(
    @Body() dto: TransferDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<Transaction> {
    if (!idempotencyKey) {
      throw new BadRequestException('El header Idempotency-Key es obligatorio');
    }
    return this.transfersService.transfer(dto, idempotencyKey);
  }
}