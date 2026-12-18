'use client';

import ArrowBack from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { Wordmark } from '@/components/ui/Logo';
import { Links } from '@/config/paths';

export default function NotFound() {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        maxWidth: 560,
        mx: 'auto',
        px: 3,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <Wordmark />
      <Typography variant="kicker" color="text.secondary" sx={{ mt: 8 }}>
        404 · tool_not_found
      </Typography>
      <Typography variant="h3" component="h1" sx={{ mt: 1.5, fontSize: { xs: 32, sm: 44 } }}>
        The agent looked everywhere. This page isn’t one of its tools.
      </Typography>
      <Button
        component={Link}
        href={Links.index}
        variant="contained"
        startIcon={<ArrowBack />}
        sx={{ mt: 4, alignSelf: 'flex-start' }}
      >
        Back to overview
      </Button>
    </Box>
  );
}
