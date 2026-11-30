import { IVPNUser } from '@/app/lib/api/users/definitions';
import { IErrorBody } from '@/app/lib/definitions.global';
import z from 'zod';

export const PasswordFormSchema = z
	.object({
		password: z.string().min(8, { error: 'Password must be at least 8 characters long.' }),
		confirmPassword: z.string(),
	})
	.refine(data => data.password === data.confirmPassword, {
		error: 'Passwords do not match.',
		path: ['confirmPassword'],
	});

export type PasswordFormState =
	| {
			data?: IVPNUser & IErrorBody;
			errors?: {
				errors: string[];
				properties?: {
					password?: {
						errors: string[];
					};
					confirmPassword?: {
						errors: string[];
					};
				};
			};
			message?: string;
	  }
	| undefined;
