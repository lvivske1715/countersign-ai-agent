import Box from '@mui/material/Box';
import type { ReactNode } from 'react';

/** Vertical page rhythm with a gentle staggered entrance, shared by every workspace page. */
export function PageStack({ children, gap = 4 }: { children: ReactNode; gap?: number }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap,
        '& > *': { animation: 'rise .55s cubic-bezier(.2,.8,.2,1) both' },
        '& > *:nth-of-type(2)': { animationDelay: '70ms' },
        '& > *:nth-of-type(3)': { animationDelay: '140ms' },
        '& > *:nth-of-type(n+4)': { animationDelay: '200ms' },
        '@keyframes rise': { from: { opacity: 0, transform: 'translateY(8px)' } },
        '@media (prefers-reduced-motion: reduce)': { '& > *': { animation: 'none' } },
      }}
    >
      {children}
    </Box>
  );
}
