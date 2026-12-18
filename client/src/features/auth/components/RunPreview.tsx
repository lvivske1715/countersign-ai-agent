import CheckCircle from '@mui/icons-material/CheckCircle';
import HourglassTop from '@mui/icons-material/HourglassTop';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';

type StepState = 'done' | 'waiting' | 'queued';

const STEPS: {
  tool: string;
  args: string;
  kind: 'read' | 'write';
  state: StepState;
  why: string;
}[] = [
  {
    tool: 'find_contact',
    args: '{ name: "Alvarez" }',
    kind: 'read',
    state: 'done',
    why: 'Need the patient record before booking.',
  },
  {
    tool: 'list_open_slots',
    args: '{ date: "Tue 22 Dec" }',
    kind: 'read',
    state: 'done',
    why: 'Find a free hygiene chair on Tuesday.',
  },
  {
    tool: 'book_slot',
    args: '{ time: "10:30", chair: 2 }',
    kind: 'write',
    state: 'waiting',
    why: 'Earliest slot matching her morning preference.',
  },
  {
    tool: 'send_email',
    args: '{ template: "confirmation" }',
    kind: 'write',
    state: 'queued',
    why: 'Confirm the appointment once it is booked.',
  },
];

const ICONS = {
  done: <CheckCircle sx={{ fontSize: 18, color: '#4cc38a' }} />,
  waiting: <HourglassTop sx={{ fontSize: 18, color: '#f0a54a' }} />,
  queued: <RadioButtonUnchecked sx={{ fontSize: 18, color: 'rgba(255,255,255,0.35)' }} />,
};

const mono = 'var(--font-geist-mono), ui-monospace, monospace';

/** A static illustration of a run log, shown on the sign-in screen. */
export function RunPreview() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        borderRadius: 4,
        border: '1px solid rgba(255,255,255,0.1)',
        bgcolor: 'rgba(255,255,255,0.04)',
        backdropFilter: 'blur(8px)',
        boxShadow: '0 40px 80px -40px rgba(0,0,0,0.7)',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          px: 2.5,
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          fontFamily: mono,
          fontSize: 11,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'rgba(255,255,255,0.55)',
        }}
      >
        <span>Run #1042 · Lumen Dental</span>
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          <Box
            component="span"
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: '#f0a54a',
              animation: 'pulse 1.6s ease-in-out infinite',
              '@keyframes pulse': { '50%': { opacity: 0.3 } },
            }}
          />
          Paused for approval
        </Box>
      </Box>

      <Typography
        sx={{ px: 2.5, pt: 2, color: 'rgba(255,255,255,0.92)', fontSize: 15, fontWeight: 500 }}
      >
        “Book Mrs. Alvarez for a cleaning next Tuesday morning and send her a confirmation.”
      </Typography>

      <Box
        component="ol"
        sx={{ listStyle: 'none', m: 0, px: 2, py: 1.5, display: 'grid', gap: 0.25 }}
      >
        {STEPS.map((step, index) => (
          <Box
            component="li"
            key={step.tool}
            sx={{
              display: 'grid',
              gridTemplateColumns: '18px 1fr auto',
              columnGap: 1.5,
              alignItems: 'start',
              px: 1.25,
              py: 1,
              borderRadius: 2,
              bgcolor: step.state === 'waiting' ? 'rgba(240,165,74,0.1)' : 'transparent',
              border: '1px solid',
              borderColor: step.state === 'waiting' ? 'rgba(240,165,74,0.35)' : 'transparent',
              opacity: step.state === 'queued' ? 0.55 : 1,
              animation: `stepIn .5s ${0.25 + index * 0.18}s cubic-bezier(.2,.8,.2,1) both`,
              '@keyframes stepIn': {
                from: { opacity: 0, transform: 'translateY(6px)' },
              },
            }}
          >
            <Box sx={{ pt: 0.25 }}>{ICONS[step.state]}</Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontFamily: mono, fontSize: 13, color: '#fff' }} noWrap>
                {step.tool}
                <Box component="span" sx={{ color: 'rgba(255,255,255,0.45)' }}>
                  {' '}
                  {step.args}
                </Box>
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: 'rgba(255,255,255,0.55)', mt: 0.25 }}>
                Why: {step.why}
              </Typography>
              {step.state === 'waiting' && (
                <Box sx={{ mt: 1.25, display: 'flex', gap: 1 }}>
                  <Box
                    component="span"
                    sx={{
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 99,
                      bgcolor: '#8f88ff',
                      color: '#0b0a1f',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    Approve
                  </Box>
                  <Box
                    component="span"
                    sx={{
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 99,
                      border: '1px solid rgba(255,255,255,0.2)',
                      color: 'rgba(255,255,255,0.8)',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    Reject
                  </Box>
                </Box>
              )}
            </Box>
            <Box
              component="span"
              sx={{
                fontFamily: mono,
                fontSize: 10,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                px: 0.75,
                py: 0.25,
                borderRadius: 1,
                color: step.kind === 'write' ? '#f0a54a' : 'rgba(255,255,255,0.55)',
                border: '1px solid',
                borderColor:
                  step.kind === 'write' ? 'rgba(240,165,74,0.4)' : 'rgba(255,255,255,0.15)',
              }}
            >
              {step.kind}
            </Box>
          </Box>
        ))}
      </Box>

      <Box sx={{ px: 2.5, pb: 2.25 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: mono,
            fontSize: 11.5,
            color: 'rgba(255,255,255,0.6)',
            mb: 0.75,
          }}
        >
          <span>Spend this run</span>
          <span>
            <Box component="span" sx={{ color: '#fff' }}>
              $0.014
            </Box>{' '}
            / $0.50 cap
          </span>
        </Box>
        <LinearProgress
          variant="determinate"
          value={2.8}
          sx={{
            height: 4,
            borderRadius: 99,
            bgcolor: 'rgba(255,255,255,0.1)',
            '& .MuiLinearProgress-bar': { bgcolor: '#8f88ff', borderRadius: 99 },
          }}
        />
      </Box>
    </Box>
  );
}
