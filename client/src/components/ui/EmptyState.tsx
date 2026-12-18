import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <Box sx={{ py: 6, px: 3, textAlign: 'center', color: 'text.secondary' }}>
      <Box
        sx={{
          mx: 'auto',
          width: 48,
          height: 48,
          borderRadius: 3,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'background.sunken',
          border: 1,
          borderColor: 'divider',
          color: 'text.secondary',
        }}
      >
        {icon}
      </Box>
      <Typography variant="subtitle2" color="text.primary" sx={{ mt: 2 }}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" sx={{ mt: 0.5, maxWidth: 360, mx: 'auto' }}>
          {description}
        </Typography>
      )}
    </Box>
  );
}
