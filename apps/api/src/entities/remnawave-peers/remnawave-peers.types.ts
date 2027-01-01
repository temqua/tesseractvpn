export interface RemnawavePeerInbound {
  profileUuid: string;
  profileName: string;
  inboundUuid: string;
  inboundTag: string;
  port: number | null;
  countries: string[];
}

export interface RemnawavePeerView {
  id: string;
  userId: number;
  user: {
    id: number;
    username: string;
    firstName: string | null;
    lastName: string | null;
    telegramId: string | null;
  };
  peerEmail: string;
  inboundUuid: string;
  inboundTag: string;
  status: string;
  createdAt: Date;
}

export interface RemnawavePeerConfigResult {
  peer: RemnawavePeerView;
  filename: string;
  config: string;
}
