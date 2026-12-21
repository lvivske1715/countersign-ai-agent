import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import type { RunStatus } from '@/api';
import { RUN_STATUS_META } from '../utils/runMeta';

export function RunStatusChip({
  status,
  size = 'small',
}: {
  status: RunStatus;
  size?: 'small' | 'medium';
}) {
  const meta = RUN_STATUS_META[status];
  const running = status === 'running';

  return (
    <Chip
      size={size}
      color={meta.tone}
      variant={running ? 'filled' : 'outlined'}
      label={
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          {running && (
            <Box
              component="span"
              sx={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                bgcolor: 'currentColor',
                animation: 'statusPulse 1.4s ease-in-out infinite',
                '@keyframes statusPulse': { '50%': { opacity: 0.25 } },
              }}
            />
          )}
          {meta.label}
        </Box>
      }
      icon={running ? undefined : <meta.Icon />}
      sx={{ fontWeight: 600, '& .MuiChip-icon': { fontSize: 16 } }}
    />
  );
}
