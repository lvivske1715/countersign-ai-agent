import CheckCircle from '@mui/icons-material/CheckCircle';
import HighlightOff from '@mui/icons-material/HighlightOff';
import PauseCircle from '@mui/icons-material/PauseCircle';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { CheckStatus, ServerCheck } from '../utils/serverChecks';

const STATUS: Record<CheckStatus, { Icon: typeof CheckCircle; color: string; label: string }> = {
  idle: { Icon: RadioButtonUnchecked, color: 'text.disabled', label: 'Not checked yet' },
  pass: { Icon: CheckCircle, color: 'success.main', label: 'Passed' },
  fail: { Icon: HighlightOff, color: 'error.main', label: 'Failed' },
  pause: { Icon: PauseCircle, color: 'warning.main', label: 'Paused for approval' },
  skip: { Icon: RadioButtonUnchecked, color: 'text.disabled', label: 'Not reached' },
};

export function ServerChecks({ checks }: { checks: ServerCheck[] }) {
  return (
    <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 0.25 }}>
      {checks.map(({ key, label, status }, index) => {
        const { Icon, color, label: statusLabel } = STATUS[status];

        return (
          <Box
            component="li"
            key={key}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              py: 0.75,
              opacity: status === 'skip' ? 0.55 : 1,
              transition: 'opacity .2s',
            }}
          >
            <Typography variant="mono" color="text.disabled" sx={{ fontSize: 11, width: 18 }}>
              {String(index + 1).padStart(2, '0')}
            </Typography>
            <Icon aria-label={statusLabel} sx={{ fontSize: 19, color }} />
            <Typography
              variant="body2"
              sx={{
                fontWeight: status === 'fail' || status === 'pause' ? 600 : 400,
                color: status === 'idle' || status === 'skip' ? 'text.secondary' : 'text.primary',
              }}
            >
              {label}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
