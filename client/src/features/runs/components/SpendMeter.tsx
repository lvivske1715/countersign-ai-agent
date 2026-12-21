import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { formatUsd } from '../utils/format';

/** Spend against the run's limit. Turns amber past 80% and red once the limit stopped the run. */
export function SpendMeter({
  spent,
  limit,
  stopped,
  compact,
}: {
  spent: number;
  limit: number;
  stopped?: boolean;
  compact?: boolean;
}) {
  const ratio = limit > 0 ? Math.min(1, spent / limit) : 0;
  const color = stopped ? 'error' : ratio >= 0.8 ? 'warning' : 'primary';

  return (
    <Box sx={{ minWidth: compact ? 96 : 0 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 1,
          mb: 0.75,
        }}
      >
        <Typography variant="mono" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {formatUsd(spent)}
        </Typography>
        <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
          {compact ? `/ ${formatUsd(limit)}` : `of ${formatUsd(limit)} limit`}
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={ratio * 100}
        color={color}
        aria-label={`Spent ${formatUsd(spent)} of ${formatUsd(limit)}`}
        sx={{ height: compact ? 4 : 6, borderRadius: 99, bgcolor: 'background.sunken' }}
      />
    </Box>
  );
}
