import Chip from '@mui/material/Chip';
import type { UserRole } from '@/api';
import { ROLE_META } from '@/config/roles';

export function RoleChip({ role }: { role: UserRole }) {
  const { label, color } = ROLE_META[role];

  return <Chip size="small" label={label} color={color} variant="outlined" />;
}
