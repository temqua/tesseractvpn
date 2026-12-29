import { Module } from '@nestjs/common';
import { RemnawaveModule } from '../remnawave/remnawave.module';
import { RemnawavePeersController } from './remnawave-peers.controller';
import { RemnawavePeersRepository } from './remnawave-peers.repository';
import { RemnawavePeersService } from './remnawave-peers.service';
import { RemnawaveUserPeersController } from './remnawave-user-peers.controller';

@Module({
  imports: [RemnawaveModule],
  controllers: [RemnawavePeersController, RemnawaveUserPeersController],
  providers: [RemnawavePeersService, RemnawavePeersRepository],
  exports: [RemnawavePeersService],
})
export class RemnawavePeersModule {}
