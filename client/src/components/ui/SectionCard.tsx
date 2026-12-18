import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface SectionCardProps {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  fill?: boolean;
}

export function SectionCard({
  kicker,
  title,
  description,
  action,
  children,
  flush,
  fill = true,
}: SectionCardProps) {
  return (
    <Card
      component="section"
      sx={{ height: fill ? '100%' : 'auto', display: 'flex', flexDirection: 'column' }}
    >
      <Box
        sx={{
          px: 2.5,
          pt: 2.25,
          pb: 2,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          {kicker && (
            <Typography variant="kicker" color="text.secondary">
              {kicker}
            </Typography>
          )}
          <Typography variant="h6" component="h2" sx={{ mt: kicker ? 0.5 : 0 }}>
            {title}
          </Typography>
          {description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
            </Typography>
          )}
        </Box>
        {action}
      </Box>
      <Box sx={{ p: flush ? 0 : 2.5, flex: 1 }}>{children}</Box>
    </Card>
  );
}
