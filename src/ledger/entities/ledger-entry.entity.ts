import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  type Relation
} from 'typeorm';
import { Transaction } from './transaction.entity.js';
import { Account } from '../../accounts/entities/account.entity.js';

export enum EntryDirection {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT',
}

@Entity('ledger_entries')
@Index(['accountId', 'createdAt', 'id']) // Optimiza la paginación por cursor
export class LedgerEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'transaction_id', type: 'uuid' })
  transactionId: string;

  @ManyToOne(() => Transaction, (tx) => tx.entries, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'transaction_id' })
  transaction: Relation<Transaction>;

  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @ManyToOne(() => Account, (account) => account.entries, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account: Relation<Account>;

  @Column({
    type: 'enum',
    enum: EntryDirection,
  })
  direction: EntryDirection;

  // Siempre positivo en centavos; el signo lo define `direction`.
  @Column({ type: 'bigint' })
  amount: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}