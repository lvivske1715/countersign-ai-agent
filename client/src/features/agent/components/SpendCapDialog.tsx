'use client';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { type FormEvent, useState } from 'react';
import { useUpdateSpendCap } from '@/api';
import { getErrorMessage } from '@/lib/getErrorMessage';

interface SpendCapDialogProps {
  open: boolean;
  current: number;
  min: number;
  max: number;
  onClose: () => void;
}

export function SpendCapDialog(props: SpendCapDialogProps) {
  // Remounted on every open, so the field starts from the saved value.
  return props.open ? <CapForm {...props} /> : null;
}

function CapForm({ current, min, max, onClose }: SpendCapDialogProps) {
  const update = useUpdateSpendCap();
  const [value, setValue] = useState(current.toFixed(2));

  const amount = Number(value);
  const invalid = !value.trim() || Number.isNaN(amount) || amount < min || amount > max;

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (!invalid) {
      update.mutate(Math.round(amount * 100) / 100, { onSuccess: onClose });
    }
  };

  return (
    <Dialog open onClose={update.isPending ? undefined : onClose} maxWidth="xs" fullWidth>
      <form onSubmit={submit} noValidate>
        <DialogTitle sx={{ fontWeight: 650, letterSpacing: '-0.02em' }}>
          Spend cap per run
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2.5 }}>
            The most any single run in this workspace may spend on model calls. Operators can choose
            a lower limit when they start a run, never a higher one.
          </DialogContentText>
          <TextField
            autoFocus
            fullWidth
            label="Cap per run"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            error={invalid}
            helperText={`Between $${min.toFixed(2)} and $${max.toFixed(2)}`}
            slotProps={{
              input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
              htmlInput: { inputMode: 'decimal', 'aria-label': 'Cap per run in US dollars' },
            }}
          />
          {update.isError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {getErrorMessage(update.error)}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={invalid} loading={update.isPending}>
            Save cap
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
