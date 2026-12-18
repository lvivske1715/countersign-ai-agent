import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';

const RULES = [
  'Your session is pinned to this workspace on the server, never chosen by the browser.',
  'Your role is reloaded from the database on every request, so a demotion applies at once.',
  'Deactivated accounts lose access immediately, even with a valid cookie.',
];

export function SessionSecurityCard({ workspaceName }: { workspaceName: string }) {
  return (
    <Card
      sx={(theme) => ({
        p: 2.5,
        borderColor: theme.alpha((theme.vars || theme).palette.primary.main, 0.3),
        background: `linear-gradient(160deg, ${theme.alpha(
          (theme.vars || theme).palette.primary.main,
          0.08,
        )}, transparent 60%)`,
      })}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main' }}>
        <LockOutlined sx={{ fontSize: 18 }} />
        <Typography variant="kicker">Tenant boundary</Typography>
      </Box>
      <Typography variant="h6" component="h2" sx={{ mt: 1.25 }}>
        Nothing in {workspaceName} is visible to another workspace.
      </Typography>
      <Box component="ol" sx={{ m: 0, mt: 2, p: 0, listStyle: 'none', display: 'grid', gap: 1.25 }}>
        {RULES.map((rule, index) => (
          <Box component="li" key={rule} sx={{ display: 'flex', gap: 1.5 }}>
            <Typography variant="mono" color="primary.main" sx={{ lineHeight: 1.6 }}>
              {index + 1}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {rule}
            </Typography>
          </Box>
        ))}
      </Box>
    </Card>
  );
}
