import { authSessionKey, parseJWT } from '@/app/lib/api/auth';
import PasswordForm from '@/features/profile/components/password-form';
import { usersSSRClient } from '@/features/users/lib/ssr-client';
import { cookies } from 'next/headers';
import { redirect, RedirectType } from 'next/navigation';

export default async function ProfilePage() {
	const cookieStore = await cookies();
	const token = cookieStore.get(authSessionKey)?.value;
	const parsed = token ? parseJWT(token) : null;

	if (!parsed) {
		redirect('/login', RedirectType.replace);
	}

	const user = await usersSSRClient.getById(String(parsed.id));

	return <PasswordForm user={user} />;
}
