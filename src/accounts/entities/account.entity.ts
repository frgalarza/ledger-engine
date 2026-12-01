import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  type Relation
} from 'typeorm';
import { LedgerEntry } from '../../ledger/entities/ledger-entry.entity.js';

export enum AccountType {
  USER = 'USER',
  SYSTEM = 'SYSTEM',
}

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_name', length: 120 })
  ownerName: string;

  @Column({ length: 3, default: 'ARS' })
  currency: string;

  @Column({
    type: 'enum',
    enum: AccountType,
    default: AccountType.USER,
  })
  type: AccountType;

  // Guardado en centavos (ej: $100.50 = "10050").
  // TypeORM devuelve bigint como string para evitar pérdida de precisión en JS.
  @Column({ type: 'bigint', default: '0' })
  balance: string;

  @OneToMany(() => LedgerEntry, (entry) => entry.account)
  entries: Relation<LedgerEntry[]>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}