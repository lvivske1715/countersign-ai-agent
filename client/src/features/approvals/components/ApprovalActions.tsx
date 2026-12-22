'use client';

import CheckRounded from '@mui/icons-material/CheckRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { type Decision, type RunStep, useDecide } from '@/api';
import { usePermission } from '@/hooks/usePermission';
import { getErrorMessage } from '@/lib/getErrorMessage';

const NOTE_MAX_LENGTH = 500;

function Locked({ children }: { children: string }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', color: 'text.secondary' }}>
      <LockOutlined sx={{ fontSize: 16, mt: '2px' }} />
      <Typography variant="body2">{children}</Typography>
    </Box>
  );
}

function RejectDialog({
  open,
  loading,
  error,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  loading: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState('');

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onExited: () => setNote('') } }}
    >
      <DialogTitle sx={{ fontWeight: 650, letterSpacing: '-0.02em' }}>
        Reject this action?
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          Nothing changes. The agent is told it was rejected, with your note, and can adjust or
          leave it out.
        </DialogContentText>
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={2}
          label="Note for the agent (optional)"
          placeholder="e.g. Book Thursday afternoon instead"
          value={note}
          onChange={(event) => setNote(event.target.value.slice(0, NOTE_MAX_LENGTH))}
          helperText={`${note.length}/${NOTE_MAX_LENGTH}`}
          sx={{ mt: 2.5 }}
        />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="outlined" color="inherit" onClick={onCancel} disabled={loading}>
          Back
        </Button>
        <Button
          variant="contained"
          color="error"
          loading={loading}
          onClick={() => onConfirm(note.trim())}
        >
          Reject
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ApprovalActions({ step, runId }: { step: RunStep; runId: string }) {
  const canDecide = usePermission('approvals:decide');
  const decide = useDecide();
  const [rejecting, setRejecting] = useState(false);
  const [choice, setChoice] = useState<Decision | null>(null);

  if (!canDecide) {
    return <Locked>Only operators and admins can approve or reject actions.</Locked>;
  }

  const blocked = step.approval && !step.approval.allowed ? step.approval.message : null;

  const submit = (decision: Decision, note?: string) => {
    setChoice(decision);
    decide.mutate(
      { stepId: step.id, runId, decision, note: note || undefined },
      { onSuccess: () => setRejecting(false) },
    );
  };

  return (
    <Box sx={{ display: 'grid', gap: 1.25 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Button
          variant="contained"
          color="success"
          startIcon={<CheckRounded />}
          disabled={Boolean(blocked) || decide.isPending}
          loading={decide.isPending && choice === 'approve'}
          onClick={() => submit('approve')}
        >
          Approve and run
        </Button>
        <Button
          variant="outlined"
          color="error"
          startIcon={<CloseRounded />}
          disabled={decide.isPending}
          onClick={() => {
            decide.reset();
            setRejecting(true);
          }}
        >
          Reject
        </Button>
      </Box>
      {blocked && <Locked>{`You can reject this, but not approve it: ${blocked}`}</Locked>}
      {decide.isError && !rejecting && (
        <Alert severity="error">{getErrorMessage(decide.error)}</Alert>
      )}
      <RejectDialog
        open={rejecting}
        loading={decide.isPending}
        error={decide.isError ? getErrorMessage(decide.error) : null}
        onCancel={() => setRejecting(false)}
        onConfirm={(note) => submit('reject', note)}
      />
    </Box>
  );
}
