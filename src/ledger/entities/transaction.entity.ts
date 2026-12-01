import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
  type Relation
} from 'typeorm';
import { LedgerEntry } from './ledger-entry.entity.js';

export enum TransactionType {
  DEPOSIT = 'DEPOSIT',
  TRANSFER = 'TRANSFER',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  type: TransactionType;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @Column({ name: 'idempotency_key', unique: true, length: 128 })
  idempotencyKey: string;

  @OneToMany(() => LedgerEntry, (entry) => entry.transaction, { cascade: true })
  entries: Relation<LedgerEntry[]>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}