import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './entities/transaction.entity.js';
import { LedgerEntry } from './entities/ledger-entry.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, LedgerEntry])],
  exports: [TypeOrmModule],
})
export class LedgerModule {}