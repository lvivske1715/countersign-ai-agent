import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

export function StatCard({
  value,
  label,
  color,
}: {
  value: ReactNode;
  label: string;
  color?: string;
}) {
  return (
    <Card sx={{ px: 2.5, py: 2, height: '100%' }}>
      <Typography
        component="div"
        sx={{ fontSize: 28, fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.1, color }}
      >
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {label}
      </Typography>
    </Card>
  );
}
