import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 32 32"
      aria-hidden="true"
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    >
      <rect width="32" height="32" rx="8" fill="var(--mui-palette-primary-main)" />
      <path
        d="M8.5 16.5l4.8 4.8L23.5 11"
        fill="none"
        stroke="var(--mui-palette-primary-contrastText)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="25"
        cy="25"
        r="3.2"
        fill="var(--mui-palette-warning-main)"
        stroke="var(--mui-palette-background-paper)"
        strokeWidth="1.5"
      />
    </Box>
  );
}

export function Wordmark({ inverted = false }: { inverted?: boolean }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25 }}>
      <Logo />
      <Typography
        component="span"
        sx={{
          fontWeight: 700,
          fontSize: 19,
          letterSpacing: '-0.03em',
          color: inverted ? '#fff' : 'text.primary',
        }}
      >
        Countersign
      </Typography>
    </Box>
  );
}
