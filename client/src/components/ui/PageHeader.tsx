import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  kicker: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ kicker, title, description, actions }: PageHeaderProps) {
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 2,
      }}
    >
      <Box sx={{ maxWidth: 760 }}>
        <Typography variant="kicker" color="text.secondary">
          {kicker}
        </Typography>
        <Typography variant="h3" component="h1" sx={{ mt: 1.25, fontSize: { xs: 30, sm: 38 } }}>
          {title}
        </Typography>
        {description && (
          <Typography color="text.secondary" sx={{ mt: 1.25, fontSize: 16.5 }}>
            {description}
          </Typography>
        )}
      </Box>
      {actions}
    </Box>
  );
}
