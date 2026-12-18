import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import HubOutlined from '@mui/icons-material/HubOutlined';
import PaidOutlined from '@mui/icons-material/PaidOutlined';
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';

const GUARDRAILS = [
  {
    Icon: HubOutlined,
    color: 'primary.main',
    title: 'Tool calling',
    body: 'The model can only act through typed tools: create a task, book a slot, write an email.',
  },
  {
    Icon: FactCheckOutlined,
    color: 'warning.main',
    title: 'Human approval',
    body: 'Tools that change data pause the run until an operator approves or rejects the call.',
  },
  {
    Icon: ReceiptLong,
    color: 'info.main',
    title: 'Step-by-step log',
    body: 'Every step records which tool was called, with what input, what it returned, and why.',
  },
  {
    Icon: PaidOutlined,
    color: 'success.main',
    title: 'Spending limit',
    body: 'Token costs are counted live, and a run stops as soon as it reaches its limit.',
  },
];

export function GuardrailCards() {
  return (
    <Grid container spacing={2}>
      {GUARDRAILS.map(({ Icon, color, title, body }, index) => (
        <Grid key={title} size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card
            sx={{
              p: 2.5,
              height: '100%',
              transition: 'border-color .2s, transform .2s',
              '&:hover': { borderColor: color, transform: 'translateY(-2px)' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  color,
                  bgcolor: 'background.sunken',
                  border: 1,
                  borderColor: 'divider',
                }}
              >
                <Icon fontSize="small" />
              </Box>
              <Typography variant="mono" color="text.disabled">
                {String(index + 1).padStart(2, '0')}
              </Typography>
            </Box>
            <Typography variant="h6" component="h3" sx={{ mt: 2 }}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
              {body}
            </Typography>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
