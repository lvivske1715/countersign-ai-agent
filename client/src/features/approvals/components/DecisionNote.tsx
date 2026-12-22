'use client';

import GavelRounded from '@mui/icons-material/GavelRounded';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { StepDecision } from '@/api';
import { useWorkspaceTimezone } from '@/hooks/useWorkspaceTimezone';
import { formatInZone } from '@/lib/dates';

export function DecisionNote({ decision }: { decision: StepDecision }) {
  const timezone = useWorkspaceTimezone();
  const approved = decision.decision === 'approved';

  return (
    <Box
      sx={(theme) => ({
        mt: 1.5,
        px: 1.5,
        py: 1,
        display: 'flex',
        gap: 1.25,
        alignItems: 'flex-start',
        borderRadius: 2,
        bgcolor: theme.alpha(
          (theme.vars || theme).palette[approved ? 'success' : 'error'].main,
          0.07,
        ),
      })}
    >
      <GavelRounded
        sx={{ fontSize: 17, mt: '2px', color: approved ? 'success.main' : 'error.main' }}
      />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2">
          <Box component="span" sx={{ fontWeight: 600 }}>
            {approved ? 'Approved' : 'Rejected'} by {decision.by?.name ?? 'a former member'}
          </Box>
          <Box component="span" sx={{ color: 'text.secondary' }}>
            {' · '}
            {formatInZone(decision.at, timezone, {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Box>
        </Typography>
        {decision.note && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, fontStyle: 'italic' }}>
            “{decision.note}”
          </Typography>
        )}
      </Box>
    </Box>
  );
}
