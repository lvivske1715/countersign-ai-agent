import { type Permission, useSession } from '@/api';

/**
 * UI hint only: hides actions the user can't take. The server checks the same
 * permission on every request, so this is never the guard itself.
 */
export function usePermission(permission: Permission) {
  const { data: session } = useSession();

  return Boolean(session?.permissions.includes(permission));
}
