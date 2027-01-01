import { RemnawavePeerConfigResult } from '@/app/lib/api/remnawave-peers/definitions';
import z from 'zod';

export const RemnawavePeerFormSchema = z.object({
	userId: z.number().int().positive(),
	inboundTag: z.string().nonempty(),
	configName: z.string().nonempty(),
});

export type RemnawavePeerFormState =
	| {
			data?: RemnawavePeerConfigResult;
			errors?: {
				errors: string[];
				properties?: {
					userId?: { errors: string[] };
					inboundTag?: { errors: string[] };
					configName?: { errors: string[] };
				};
			};
	  }
	| undefined;
