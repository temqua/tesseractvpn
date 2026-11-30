import { toast } from '@/app/components/toast';
import { PasswordFormSchema, PasswordFormState } from '@/features/profile/lib/definitions';
import { treeifyError } from 'zod';
import { usersClient } from '../api/users/client';
import { IVPNUser } from '../api/users/definitions';
import { IErrorBody } from '../definitions.global';

export function getUpdatePasswordAction(id: string) {
	return async function (state: PasswordFormState, formData: FormData) {
		const body = {
			password: (formData.get('password') as string) ?? '',
			confirmPassword: (formData.get('confirmPassword') as string) ?? '',
		};
		const validatedFields = PasswordFormSchema.safeParse(body);
		if (!validatedFields.success) {
			return {
				errors: treeifyError(validatedFields.error),
			};
		}
		try {
			const response = await usersClient.update(id, { password: body.password });
			const data: IErrorBody & IVPNUser = await response.json();
			if (response.ok) {
				toast.success('Password has been successfully updated');
			}
			return {
				data,
			};
		} catch (err) {
			console.error(err);
			return {
				errors: {
					errors: [err instanceof Error ? err.message : String(err)],
				},
			};
		}
	};
}
