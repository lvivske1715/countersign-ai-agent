import { useSession } from '@/api';

export function useWorkspaceTimezone() {
  const { data: session } = useSession();

  return session?.workspace.timezone ?? 'UTC';
}
