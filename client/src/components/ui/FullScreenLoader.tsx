import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import { Logo } from './Logo';

export function FullScreenLoader() {
  return (
    <Box
      role="status"
      aria-label="Loading"
      sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
        <Logo size={40} />
        <LinearProgress sx={{ width: 120, borderRadius: 99, height: 3 }} />
      </Box>
    </Box>
  );
}
