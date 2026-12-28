import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Payment, PaymentStatus, Prisma } from '@prisma/client';
import { endOfDay, parse, startOfDay } from 'date-fns';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentListDto } from './dto/list-dto';
import { IYooKassaWebHook } from './yookassa.definitions';

@Injectable()
export class PaymentsRepository {
  constructor(private databaseService: DatabaseService) {}

  async create(dto: CreatePaymentDto) {
    return await this.databaseService.client.payment.create({
      data: {
        userId: dto.userId,
        amount: dto.amount,
        monthsCount: dto.monthsCount,
        expiresOn: dto.expiresOn,
        planId: dto.planId ?? null,
        status: dto.status,
        parentPaymentId: dto.parentPaymentId ?? null,
        currency: 'RUB',
      },
      include: {
        user: true,
        plan: true,
      },
    });
  }

  async findAll(dto?: PaymentListDto) {
    const where: Prisma.PaymentWhereInput = {};
    if (dto?.id) {
      where.id = {
        contains: dto?.id,
      };
    }
    if (dto?.from && dto?.to) {
      where.paymentDate = {
        gte: startOfDay(parse(dto.from, 'yyyy-MM-dd', new Date())),
        lte: endOfDay(parse(dto.to, 'yyyy-MM-dd', new Date())),
      };
    }
    if (dto?.monthsCount) {
      where.monthsCount = Number(dto.monthsCount);
    }
    if (dto?.amount) {
      where.amount = Number(dto.amount);
    }
    if (dto?.userId) {
      where.userId = Number(dto.userId);
    }
    if (dto?.planId) {
      where.planId = Number(dto.planId);
    }
    if (dto?.status) {
      where.status = dto.status;
    }

    const params = {
      skip: dto?.skip ? Number(dto.skip) : undefined,
      take: dto?.take ? Number(dto.take) : undefined,
      where,
      orderBy:
        dto?.orderBy && dto?.orderDirection
          ? {
              [dto.orderBy]: dto.orderDirection,
            }
          : undefined,
    };
    const countParams = {
      where,
    };
    const [data, count] = await this.databaseService.client.$transaction([
      this.databaseService.client.payment.findMany(params),
      this.databaseService.client.payment.count(countParams),
    ]);
    return {
      data,
      count,
    };
  }

  async findOne(id: string) {
    return await this.databaseService.client.payment.findUnique({
      where: {
        id,
      },
      include: {
        user: {
          include: {
            dependants: true,
          },
        },
        plan: {},
        yookassaNotifications: {
          select: {
            event: true,
            status: true,
            incomeAmount: true,
          },
        },
      },
    });
  }

  async setYookassaPaymentId(id: string, yookassaPaymentId: string) {
    return await this.databaseService.client.payment.update({
      where: { id },
      data: { yookassaPaymentId },
    });
  }

  async saveYookassaNotification(dto: IYooKassaWebHook) {
    const payment = dto.object;
    const data = {
      paymentId: payment.id,
      event: dto.event,
      status: payment.status ?? '',
      amount: payment.amount?.value ?? '0',
      currency: payment.amount?.currency ?? 'RUB',
      incomeAmount: payment.income_amount?.value ?? null,
      paymentMethod: payment.payment_method?.type ?? null,
      payload: dto as unknown as Prisma.InputJsonValue,
    };
    return await this.databaseService.client.yookassaNotification.upsert({
      where: {
        paymentId_event: {
          paymentId: payment.id,
          event: dto.event,
        },
      },
      create: data,
      update: data,
    });
  }

  async cancelPendingYookassaByUserId(userId: number) {
    return await this.databaseService.client.payment.updateMany({
      where: {
        userId,
        status: PaymentStatus.PENDING,
        yookassaPaymentId: { not: null },
      },
      data: { status: PaymentStatus.CANCELLED },
    });
  }

  async cancelIfPending(id: string) {
    return await this.databaseService.client.payment.updateMany({
      where: {
        id,
        status: PaymentStatus.PENDING,
      },
      data: { status: PaymentStatus.CANCELLED },
    });
  }

  async findPendingManualByIdPrefix(prefix: string) {
    return await this.databaseService.client.payment.findMany({
      where: {
        id: { startsWith: prefix },
        status: PaymentStatus.PENDING,
        yookassaPaymentId: null,
      },
      take: 2,
      include: {
        user: { include: { dependants: true } },
        plan: {},
      },
    });
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    return await this.databaseService.client.payment.update({
      data: {
        ...updatePaymentDto,
      },
      where: {
        id,
      },
    });
  }

  async getAllForSheet() {
    return await this.databaseService.client.payment.findMany({
      orderBy: {
        paymentDate: 'desc',
      },
      include: {
        user: {},
        plan: {},
      },
    });
  }

  // async getByDate(date: Date): Promise<Payment[]> {
  //   return await this.databaseService.client.payment.findMany({
  //     where: {
  //       paymentDate: {
  //         gte: startOfDay(date),
  //         lte: endOfDay(date),
  //       },
  //     },
  //   });
  // }

  async getByDateRange(from: Date, to: Date): Promise<Payment[]> {
    return await this.databaseService.client.payment.findMany({
      where: {
        paymentDate: {
          gte: startOfDay(from),
          lte: endOfDay(to),
        },
      },
    });
  }

  async sum() {
    const result = await this.databaseService.client.payment.aggregate({
      _sum: {
        amount: true,
      },
    });
    return result?._sum;
  }

  async remove(id: string) {
    return await this.databaseService.client.payment.delete({
      where: {
        id,
      },
    });
  }

  async getAllByUserId(userId: number): Promise<Payment[]> {
    return await this.databaseService.client.payment.findMany({
      where: {
        userId,
      },
    });
  }

  async approve(id: string) {
    return await this.databaseService.client.payment.update({
      where: {
        id,
      },
      data: {
        status: PaymentStatus.SUCCEEDED,
      },
      include: {
        user: {},
        plan: {},
      },
    });
  }
}
