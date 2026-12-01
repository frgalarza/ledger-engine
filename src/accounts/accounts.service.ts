import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account, AccountType } from './entities/account.entity.js';
import { CreateAccountDto } from './dto/create-account.dto.js';

export const SYSTEM_TREASURY_OWNER = 'SYSTEM_TREASURY';

@Injectable()
export class AccountsService implements OnModuleInit {
  private readonly logger = new Logger(AccountsService.name);

  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedSystemTreasury();
  }

  private async seedSystemTreasury(): Promise<void> {
    const existing = await this.accountRepository.findOne({
      where: {
        ownerName: SYSTEM_TREASURY_OWNER,
        type: AccountType.SYSTEM,
      },
    });

    if (!existing) {
      const treasury = this.accountRepository.create({
        ownerName: SYSTEM_TREASURY_OWNER,
        currency: 'ARS',
        type: AccountType.SYSTEM,
        balance: '0',
      });
      await this.accountRepository.save(treasury);
      this.logger.log(`Cuenta de sistema ${SYSTEM_TREASURY_OWNER} creada`);
    }
  }

  async create(dto: CreateAccountDto): Promise<Account> {
    const account = this.accountRepository.create({
      ownerName: dto.ownerName,
      currency: (dto.currency ?? 'ARS').toUpperCase(),
      type: AccountType.USER,
      balance: '0',
    });

    return this.accountRepository.save(account);
  }

  async findById(id: string): Promise<Account> {
    const account = await this.accountRepository.findOne({ where: { id } });

    if (!account) {
      throw new NotFoundException(`Cuenta con ID ${id} no encontrada`);
    }

    return account;
  }

  async getSystemTreasury(currency = 'ARS'): Promise<Account> {
    const treasury = await this.accountRepository.findOne({
      where: {
        ownerName: SYSTEM_TREASURY_OWNER,
        type: AccountType.SYSTEM,
        currency: currency.toUpperCase(),
      },
    });

    if (!treasury) {
      throw new NotFoundException(`Cuenta de tesorería para ${currency} no encontrada`);
    }

    return treasury;
  }
}