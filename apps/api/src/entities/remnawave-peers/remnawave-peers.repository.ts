import { Injectable } from '@nestjs/common';
import { Prisma, RemnawavePeer } from '@prisma/client';
import { DatabaseService } from '../../database.service';

const peerWithUser = {
  user: {
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      telegramId: true,
    },
  },
} satisfies Prisma.RemnawavePeerInclude;

export type RemnawavePeerWithUser = Prisma.RemnawavePeerGetPayload<{
  include: typeof peerWithUser;
}>;

export type RemnawavePeerTx = Prisma.TransactionClient;

@Injectable()
export class RemnawavePeersRepository {
  constructor(private databaseService: DatabaseService) {}

  async withProfileLock<T>(
    profileUuid: string,
    callback: (tx: RemnawavePeerTx) => Promise<T>,
  ): Promise<T> {
    return await this.databaseService.client.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`remnawave-peer:${profileUuid}`})::bigint)`;
        return await callback(tx);
      },
      { maxWait: 10_000, timeout: 60_000 },
    );
  }

  async list(): Promise<RemnawavePeerWithUser[]> {
    return await this.databaseService.client.remnawavePeer.findMany({
      include: peerWithUser,
      orderBy: { createdAt: 'desc' },
    });
  }

  async listByUser(userId: number): Promise<RemnawavePeerWithUser[]> {
    return await this.databaseService.client.remnawavePeer.findMany({
      where: { userId },
      include: peerWithUser,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string): Promise<RemnawavePeerWithUser | null> {
    return await this.databaseService.client.remnawavePeer.findUnique({
      where: { id },
      include: peerWithUser,
    });
  }

  async findByUserAndInbound(
    userId: number,
    inboundUuid: string,
    tx?: RemnawavePeerTx,
  ): Promise<RemnawavePeer | null> {
    return await (tx ?? this.databaseService.client).remnawavePeer.findUnique({
      where: { userId_inboundUuid: { userId, inboundUuid } },
    });
  }

  async findUserById(userId: number) {
    return await this.databaseService.client.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        telegramId: true,
      },
    });
  }

  async create(
    data: {
      userId: number;
      inboundUuid: string;
      inboundTag: string;
      peerEmail: string;
      publicKey: string;
      configName: string;
      encryptedPrivateKey: string;
    },
    tx?: RemnawavePeerTx,
  ): Promise<RemnawavePeer> {
    return await (tx ?? this.databaseService.client).remnawavePeer.create({
      data,
    });
  }

  async update(
    id: string,
    data: {
      publicKey?: string;
      peerEmail?: string;
      status?: Prisma.RemnawavePeerUpdateInput['status'];
    },
    tx?: RemnawavePeerTx,
  ): Promise<RemnawavePeer> {
    return await (tx ?? this.databaseService.client).remnawavePeer.update({
      where: { id },
      data,
    });
  }

  async delete(id: string, tx?: RemnawavePeerTx): Promise<void> {
    await (tx ?? this.databaseService.client).remnawavePeer.delete({
      where: { id },
    });
  }
}
