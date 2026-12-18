'use client';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import { useSession } from '@/api';
import { ROLE_META } from '@/config/roles';
import { displayName } from '@/lib/displayName';
import { GuardrailCards } from './GuardrailCards';
import { MembersCard } from './MembersCard';
import { PermissionMatrix } from './PermissionMatrix';
import { SessionSecurityCard } from './SessionSecurityCard';

const dateline = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function greeting(date: Date) {
  const hour = date.getHours();

  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

const ROLE_SUMMARY = {
  admin:
    'You configure which tools the agent may use, who may approve them, and how much a run may spend.',
  operator: 'You start agent runs and decide on every action that would change data.',
  viewer:
    'You can read every run log and audit trail, but you can’t start runs or approve actions.',
};

export function OverviewPage() {
  const { data: session } = useSession();

  if (!session) {
    return null;
  }

  const { user, workspace } = session;
  const now = new Date();

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 5,
        '& > *': { animation: 'rise .6s cubic-bezier(.2,.8,.2,1) both' },
        '& > *:nth-of-type(2)': { animationDelay: '80ms' },
        '& > *:nth-of-type(3)': { animationDelay: '160ms' },
        '@keyframes rise': { from: { opacity: 0, transform: 'translateY(8px)' } },
      }}
    >
      <Box component="header">
        <Typography variant="kicker" color="text.secondary">
          {dateline.format(now)} · {workspace.name}
        </Typography>
        <Typography variant="h3" component="h1" sx={{ mt: 1.5, fontSize: { xs: 34, sm: 44 } }}>
          {greeting(now)}, {displayName(user.name)}.
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 720, fontSize: 17 }}>
          {workspace.description} You’re signed in as{' '}
          <Box component="strong" sx={{ color: 'text.primary' }}>
            {ROLE_META[user.role].label.toLowerCase()}
          </Box>
          . {ROLE_SUMMARY[user.role]}
        </Typography>
      </Box>

      <Box component="section" aria-labelledby="guardrails">
        <Typography id="guardrails" variant="kicker" color="text.secondary" sx={{ mb: 1.5 }}>
          How every run is kept under control
        </Typography>
        <GuardrailCards />
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <PermissionMatrix currentRole={user.role} />
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }} sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}>
          <MembersCard currentUserId={user.id} />
          <SessionSecurityCard workspaceName={workspace.name} />
        </Grid>
      </Grid>
    </Box>
  );
}
