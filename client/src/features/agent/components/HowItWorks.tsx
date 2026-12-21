import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { SectionCard } from '@/components/ui/SectionCard';

const STEPS = [
  {
    title: 'Claude plans the task',
    body: 'It sees your task, the time in this workspace, and only the tools your role may use.',
  },
  {
    title: 'The server checks every tool call',
    body: 'Your current role, the tool’s settings and the input are checked before anything runs.',
  },
  {
    title: 'Reads run, writes wait',
    body: 'Look-ups run straight away. Creating, booking and emailing pause for a person’s approval.',
  },
  {
    title: 'Everything is logged',
    body: 'Each step keeps its input, its result, the model’s reason and its cost.',
  },
];

export function HowItWorks() {
  return (
    <SectionCard kicker="How a run works" title="Four steps, all on the server" fill={false}>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 2 }}>
        {STEPS.map((step, index) => (
          <Box component="li" key={step.title} sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              sx={{
                flexShrink: 0,
                width: 26,
                height: 26,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                typography: 'mono',
                fontSize: 12,
                fontWeight: 600,
                color: 'primary.main',
                border: 1,
                borderColor: 'divider',
                bgcolor: 'background.sunken',
              }}
            >
              {index + 1}
            </Box>
            <Box>
              <Typography variant="subtitle2">{step.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {step.body}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </SectionCard>
  );
}
