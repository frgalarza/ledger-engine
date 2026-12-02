import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Account, AccountType } from '../accounts/entities/account.entity.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { Transaction, TransactionType } from '../ledger/entities/transaction.entity.js';
import { EntryDirection, LedgerEntry } from '../ledger/entities/ledger-entry.entity.js';
import { DepositDto } from './dto/deposit.dto.js';
import { TransferDto } from './dto/transfer.dto.js';

@Injectable()
export class TransfersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly accountsService: AccountsService,
  ) {}

  async deposit(dto: DepositDto, idempotencyKey: string): Promise<Transaction> {
    const treasury = await this.accountsService.getSystemTreasury();

    return this.executeDoubleEntry({
      fromAccountId: treasury.id,
      toAccountId: dto.accountId,
      amount: BigInt(dto.amount),
      type: TransactionType.DEPOSIT,
      description: dto.description ?? 'Depósito en cuenta',
      idempotencyKey,
      allowNegativeSource: true, // SYSTEM_TREASURY actúa como fuente externa
    });
  }

  async transfer(dto: TransferDto, idempotencyKey: string): Promise<Transaction> {
    if (dto.fromAccountId === dto.toAccountId) {
      throw new BadRequestException('La cuenta origen y destino no pueden ser la misma');
    }

    return this.executeDoubleEntry({
      fromAccountId: dto.fromAccountId,
      toAccountId: dto.toAccountId,
      amount: BigInt(dto.amount),
      type: TransactionType.TRANSFER,
      description: dto.description ?? null,
      idempotencyKey,
      allowNegativeSource: false,
    });
  }

  private async executeDoubleEntry(params: {
    fromAccountId: string;
    toAccountId: string;
    amount: bigint;
    type: TransactionType;
    description: string | null;
    idempotencyKey: string;
    allowNegativeSource: boolean;
  }): Promise<Transaction> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const sortedIds = [params.fromAccountId, params.toAccountId].sort();

      const accounts = await queryRunner.manager
        .createQueryBuilder(Account, 'account')
        .where('account.id IN (:...ids)', { ids: sortedIds })
        .orderBy('account.id', 'ASC')
        .setLock('pessimistic_write')
        .getMany();

      const fromAccount = accounts.find((a) => a.id === params.fromAccountId);
      const toAccount = accounts.find((a) => a.id === params.toAccountId);

      if (!fromAccount || !toAccount) {
        throw new NotFoundException('Una o ambas cuentas no existen');
      }

      if (fromAccount.currency !== toAccount.currency) {
        throw new BadRequestException('Las cuentas deben tener la misma moneda');
      }

      const fromBalance = BigInt(fromAccount.balance);
      const toBalance = BigInt(toAccount.balance);

      if (!params.allowNegativeSource && fromBalance < params.amount) {
        throw new UnprocessableEntityException('Saldo insuficiente en la cuenta origen');
      }

      fromAccount.balance = (fromBalance - params.amount).toString();
      toAccount.balance = (toBalance + params.amount).toString();
      await queryRunner.manager.save([fromAccount, toAccount]);

      const transaction = queryRunner.manager.create(Transaction, {
        type: params.type,
        description: params.description,
        idempotencyKey: params.idempotencyKey,
        entries: [
          queryRunner.manager.create(LedgerEntry, {
            accountId: fromAccount.id,
            direction: EntryDirection.DEBIT,
            amount: params.amount.toString(),
          }),
          queryRunner.manager.create(LedgerEntry, {
            accountId: toAccount.id,
            direction: EntryDirection.CREDIT,
            amount: params.amount.toString(),
          }),
        ],
      });

      const savedTx = await queryRunner.manager.save(transaction);
      await queryRunner.commitTransaction();

      return savedTx;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}