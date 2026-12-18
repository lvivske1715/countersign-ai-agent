'use client';

import LockOutlined from '@mui/icons-material/LockOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { RoleChip } from '@/components/ui/RoleChip';
import { type Tool, type ToolRole, useUpdateToolPolicy } from '@/api';
import { getErrorMessage } from '@/lib/getErrorMessage';

const ROLE_OPTIONS: { role: ToolRole; description: string }[] = [
  { role: 'admin', description: 'Configure tools and limits; can also run and approve.' },
  { role: 'operator', description: 'Start runs and decide on actions that change data.' },
];

function AccessForm({ tool, onClose }: { tool: Tool; onClose: () => void }) {
  const [enabled, setEnabled] = useState(tool.policy.enabled);
  const [roles, setRoles] = useState<ToolRole[]>(tool.policy.allowedRoles);
  const update = useUpdateToolPolicy();

  const isDefault =
    enabled &&
    roles.length === tool.defaultRoles.length &&
    tool.defaultRoles.every((r) => roles.includes(r));

  const toggleRole = (role: ToolRole) =>
    setRoles((current) =>
      current.includes(role) ? current.filter((r) => r !== role) : [...current, role],
    );

  const save = () =>
    update.mutate({ name: tool.name, enabled, allowedRoles: roles }, { onSuccess: onClose });

  return (
    <>
      <DialogTitle sx={{ pb: 0.5 }}>
        <Typography
          variant="kicker"
          color="text.secondary"
          component="span"
          sx={{ display: 'block' }}
        >
          Tool access
        </Typography>
        <Box component="span" sx={{ fontWeight: 650, letterSpacing: '-0.02em' }}>
          {tool.title}
        </Box>
        <Typography
          variant="mono"
          color="text.secondary"
          component="span"
          sx={{ display: 'block' }}
        >
          {tool.name}
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2.5, pt: '16px !important' }}>
        <Box
          sx={{
            p: 2,
            borderRadius: 2.5,
            border: 1,
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle2">Switched on</Typography>
            <Typography variant="body2" color="text.secondary">
              When off, no run can call this tool, whatever the caller’s role.
            </Typography>
          </Box>
          <Switch
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            slotProps={{ input: { 'aria-label': 'Tool switched on' } }}
          />
        </Box>

        <Box>
          <Typography variant="subtitle2">Who may let the agent use it</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            A run can only call this tool if the person who started it has one of these roles.
          </Typography>
          <Box sx={{ display: 'grid', gap: 0.5 }}>
            {ROLE_OPTIONS.map(({ role, description }) => (
              <FormControlLabel
                key={role}
                disabled={!enabled}
                control={
                  <Checkbox checked={roles.includes(role)} onChange={() => toggleRole(role)} />
                }
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 0.5 }}>
                    <RoleChip role={role} />
                    <Typography variant="body2" color="text.secondary">
                      {description}
                    </Typography>
                  </Box>
                }
                sx={{ mx: 0, alignItems: 'center' }}
              />
            ))}
            <FormControlLabel
              disabled
              control={<Checkbox checked={false} />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 0.5 }}>
                  <RoleChip role="viewer" />
                  <Typography variant="body2" color="text.disabled">
                    Viewers can’t start runs, so they never call tools.
                  </Typography>
                </Box>
              }
              sx={{ mx: 0 }}
            />
          </Box>
          {enabled && roles.length === 0 && (
            <Alert severity="warning" sx={{ mt: 1.5 }}>
              With no roles selected, nobody can use this tool. Switching it off says the same thing
              more clearly.
            </Alert>
          )}
        </Box>

        {tool.requiresApproval && (
          <Box
            sx={{
              display: 'flex',
              gap: 1.25,
              p: 1.75,
              borderRadius: 2.5,
              bgcolor: 'background.sunken',
              color: 'text.secondary',
            }}
          >
            <LockOutlined sx={{ fontSize: 18, mt: 0.25, color: 'warning.main' }} />
            <Typography variant="body2">
              This tool changes data, so every call waits for a person’s approval. That’s built in
              and can’t be turned off here.
            </Typography>
          </Box>
        )}

        {update.isError && <Alert severity="error">{getErrorMessage(update.error)}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: 'space-between' }}>
        <Button
          color="inherit"
          disabled={isDefault || update.isPending}
          onClick={() => {
            setEnabled(true);
            setRoles([...tool.defaultRoles]);
          }}
        >
          Reset to defaults
        </Button>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button variant="contained" onClick={save} loading={update.isPending}>
            Save
          </Button>
        </Box>
      </DialogActions>
    </>
  );
}

export function ToolAccessDialog({ tool, onClose }: { tool: Tool | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(tool)} onClose={onClose} maxWidth="sm" fullWidth>
      {tool && <AccessForm key={tool.name} tool={tool} onClose={onClose} />}
    </Dialog>
  );
}
