export interface RemnawavePeerInbound {
	profileUuid: string;
	profileName: string;
	inboundTag: string;
	port: number | null;
	countries: string[];
}

export interface RemnawavePeerView {
	id: string;
	userId: number | null;
	user: {
		id: number;
		username: string;
		firstName: string | null;
		lastName: string | null;
		telegramId: string | null;
	} | null;
	peerEmail: string;
	inboundTag: string;
	createdAt: string;
}

export interface RemnawavePeerConfigResult {
	peer: RemnawavePeerView;
	filename: string;
	config: string;
}
