import { User, Workspace } from '../models';
import { HttpError } from '../utils/HttpError';
import { hashPassword, verifyPassword } from './password.service';
import { signSessionToken } from './token.service';

const dummyHash = hashPassword('timing-safe-placeholder');

export async function loginWithPassword(email: string, password: string) {
  const user = await User.findOne({
    where: { email: email.trim().toLowerCase() },
    include: [{ model: Workspace, as: 'workspace' }],
  });

  const passwordOk = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));

  if (!user || !passwordOk) {
    throw new HttpError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new HttpError(403, 'This account has been deactivated', 'ACCOUNT_INACTIVE');
  }

  await user.update({ lastLoginAt: new Date() });

  return { user, token: signSessionToken(user) };
}
