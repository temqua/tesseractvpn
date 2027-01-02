import { RemnawavePeerConfigResult } from '@/app/lib/api/remnawave-peers/definitions';
import z from 'zod';

export const RemnawavePeerFormSchema = z
	.object({
		userId: z.number().int().positive().optional(),
		peerEmail: z.string().optional(),
		inboundTag: z.string().nonempty(),
		configName: z.string().nonempty(),
	})
	.refine(data => Boolean(data.userId) || Boolean(data.peerEmail), {
		message: 'Выберите пользователя или укажите peer email',
		path: ['peerEmail'],
	});

export type RemnawavePeerFormState =
	| {
			data?: RemnawavePeerConfigResult;
			errors?: {
				errors: string[];
				properties?: {
					userId?: { errors: string[] };
					peerEmail?: { errors: string[] };
					inboundTag?: { errors: string[] };
					configName?: { errors: string[] };
				};
			};
	  }
	| undefined;
