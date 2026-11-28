import bcrypt from 'bcryptjs';
import type { StoredUser } from './storage.ts';

export function createConfiguredDevelopmentAdmin(
  env: NodeJS.ProcessEnv,
): StoredUser | null {
  if (env.NODE_ENV === 'production') {
    return null;
  }

  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  if (!email || !password) {
    return null;
  }

  return {
    id: 'usr-admin-configured-development',
    name: env.ADMIN_NAME?.trim() || 'Restaurant Administrator',
    email,
    role: 'Admin',
    passwordHash: bcrypt.hashSync(password, 10),
    createdAt: new Date().toISOString(),
  };
}

export function matchesConfiguredDevelopmentAdmin(
  email: string,
  password: string,
  admin: StoredUser | null,
): admin is StoredUser {
  return (
    admin !== null &&
    email.trim().toLowerCase() === admin.email &&
    bcrypt.compareSync(password, admin.passwordHash)
  );
}
