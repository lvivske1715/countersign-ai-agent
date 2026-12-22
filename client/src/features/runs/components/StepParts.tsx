'use client';

import ExpandMore from '@mui/icons-material/ExpandMore';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Collapse from '@mui/material/Collapse';
import Typography from '@mui/material/Typography';
import { type ReactNode, useState } from 'react';

export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ mt: 1.25 }}>
      <ButtonBase
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        sx={{
          gap: 0.5,
          px: 0.75,
          py: 0.25,
          ml: -0.75,
          borderRadius: 1.5,
          color: 'text.secondary',
          fontSize: 13,
          fontWeight: 600,
          '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
        }}
      >
        <ExpandMore
          sx={{
            fontSize: 18,
            transition: 'transform .2s',
            transform: open ? 'none' : 'rotate(-90deg)',
          }}
        />
        {label}
      </ButtonBase>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ pt: 1 }}>{children}</Box>
      </Collapse>
    </Box>
  );
}

export function ReasonBlock({ reason }: { reason: string | null }) {
  return (
    <Box sx={{ mt: 1.25, pl: 1.5, py: 0.25, borderLeft: 3, borderColor: 'primary.main' }}>
      <Typography variant="kicker" color="text.secondary" sx={{ fontSize: 10.5 }}>
        Why
      </Typography>
      <Typography variant="body2" sx={{ fontStyle: reason ? 'normal' : 'italic' }}>
        {reason ?? 'The model gave no reason for this call.'}
      </Typography>
    </Box>
  );
}
