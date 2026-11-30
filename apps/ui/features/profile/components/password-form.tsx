'use client';
import { Button } from '@/app/components/button';
import ContentArea from '@/app/components/content-area';
import { FieldSet } from '@/app/components/field';
import FormField from '@/app/components/form-field';
import { Input } from '@/app/components/input';
import { getUpdatePasswordAction } from '@/app/lib/actions/profile';
import { IVPNUserDTO } from '@/app/lib/api/users/definitions';
import { useActionState, useEffect, useRef } from 'react';
import { PasswordFormState } from '../lib/definitions';

export default function PasswordForm({ user }: { user: IVPNUserDTO }) {
	const updatePasswordAction = getUpdatePasswordAction(String(user.id));
	const [state, formAction, isPending] = useActionState<PasswordFormState, FormData>(updatePasswordAction, {});
	const formRef = useRef<HTMLFormElement>(null);

	useEffect(() => {
		if (state?.data && !state.errors) {
			formRef.current?.reset();
		}
	}, [state?.data, state?.errors]);

	return (
		<ContentArea>
			<header className="mb-6">
				<h1 className="text-2xl font-semibold">Edit user</h1>
				<p className="mt-1 text-sm text-muted-foreground">Signed in as {user.username}</p>
			</header>
			<form ref={formRef} action={formAction} className="max-w-sm">
				<FieldSet>
					<FormField id="password" label="Password" errors={state?.errors?.properties?.password?.errors}>
						<Input
							id="password"
							name="password"
							type="password"
							placeholder="Password"
							autoComplete="new-password"
							required
							aria-invalid={Boolean(state?.errors?.properties?.password?.errors?.length)}
						/>
					</FormField>
					<FormField
						id="confirmPassword"
						label="Confirm password"
						errors={state?.errors?.properties?.confirmPassword?.errors}
					>
						<Input
							id="confirmPassword"
							name="confirmPassword"
							type="password"
							placeholder="Confirm password"
							autoComplete="new-password"
							required
							aria-invalid={Boolean(state?.errors?.properties?.confirmPassword?.errors?.length)}
						/>
					</FormField>
					{state?.errors?.errors?.length ? (
						<p role="alert" className="text-sm text-destructive">
							{state.errors.errors.join(', ')}
						</p>
					) : null}
					<Button type="submit" disabled={isPending}>
						Save changes
					</Button>
				</FieldSet>
			</form>
		</ContentArea>
	);
}
