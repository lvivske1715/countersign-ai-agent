'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { ThemeToggle } from '@/components/ThemeSwitcher';
import { Wordmark } from '@/components/ui/Logo';
import { type LoginInput, useLogin } from '@/api';
import type { DemoAccount } from '@/config/demo';
import { env } from '@/config/env';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { safeNext } from '../utils/safeNext';
import { DemoAccounts } from './DemoAccounts';
import { RunPreview } from './RunPreview';

const GUARANTEES = [
  ['Asks first', 'Bookings, tasks and emails wait for a human to approve them.'],
  ['Shows its work', 'Every tool call is logged with its input, output and reason.'],
  ['Stays on budget', 'Each run stops as soon as it reaches its spending limit.'],
];

export function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useLogin();
  const [form, setForm] = useState<LoginInput>({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const signIn = (input: LoginInput) => {
    setError(null);
    login.mutate(input, {
      onSuccess: () => router.replace(safeNext(searchParams.get('next'))),
      onError: (err) => setError(getErrorMessage(err)),
      onSettled: () => setPendingEmail(null),
    });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password.');

      return;
    }

    signIn(form);
  };

  const onPickDemo = (account: DemoAccount) => {
    if (!env.demoPassword) {
      setForm({ email: account.email, password: '' });

      return;
    }

    setPendingEmail(account.email);
    setForm({ email: account.email, password: env.demoPassword });
    signIn({ email: account.email, password: env.demoPassword });
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', lg: '1.05fr 1fr' },
      }}
    >
      <Box
        component="section"
        sx={{
          display: { xs: 'none', lg: 'flex' },
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          px: 6,
          py: 5,
          color: '#fff',
          bgcolor: '#0b0b1a',
          backgroundImage: [
            'radial-gradient(1000px 600px at 0% 0%, rgba(99,88,255,0.45), transparent 60%)',
            'radial-gradient(700px 500px at 100% 100%, rgba(240,165,74,0.18), transparent 60%)',
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)',
            'linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          ].join(','),
          backgroundSize: 'auto, auto, 32px 32px, 32px 32px',
        }}
      >
        <Wordmark inverted />

        <Box sx={{ my: 'auto', py: 4, maxWidth: 560 }}>
          <Typography variant="kicker" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            Human-in-the-loop AI agents
          </Typography>
          <Typography
            variant="h2"
            component="h1"
            sx={{ mt: 2, fontSize: { lg: 44, xl: 50 }, color: '#fff' }}
          >
            An agent that does the work,{' '}
            <Box component="span" sx={{ color: '#b0abff' }}>
              and asks before it acts.
            </Box>
          </Typography>
          <Typography sx={{ mt: 2, fontSize: 16, color: 'rgba(255,255,255,0.7)', maxWidth: 500 }}>
            It books appointments, creates CRM tasks and drafts emails through tool calls. Anything
            that changes your data waits for a person to approve it.
          </Typography>

          <Box sx={{ mt: 4 }}>
            <RunPreview />
          </Box>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 3 }}>
          {GUARANTEES.map(([title, body]) => (
            <Box key={title} sx={{ borderTop: '1px solid rgba(255,255,255,0.15)', pt: 1.5 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{title}</Typography>
              <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', mt: 0.5 }}>
                {body}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box
        component="section"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 2.5, sm: 6 },
          py: { xs: 3, sm: 5 },
          bgcolor: 'background.default',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: { lg: 'none' } }}>
            <Wordmark />
          </Box>
          <Box sx={{ ml: 'auto' }}>
            <ThemeToggle />
          </Box>
        </Box>

        <Box
          sx={{
            my: 'auto',
            py: 4,
            mx: 'auto',
            width: '100%',
            maxWidth: 460,
            animation: 'rise .6s cubic-bezier(.2,.8,.2,1) both',
            '@keyframes rise': { from: { opacity: 0, transform: 'translateY(8px)' } },
          }}
        >
          <Typography variant="h4" component="h2">
            Sign in
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Use your work account to open your workspace.
          </Typography>

          <Stack component="form" onSubmit={onSubmit} noValidate spacing={2} sx={{ mt: 4 }}>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              required
            />

            {error && (
              <Alert severity="error" variant="outlined" role="alert">
                {error}
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              loading={login.isPending && !pendingEmail}
              disabled={login.isPending}
            >
              Continue
            </Button>
          </Stack>

          <Divider sx={{ my: 4 }}>
            <Typography variant="kicker" color="text.secondary">
              Or open a demo workspace
            </Typography>
          </Divider>

          <DemoAccounts
            pendingEmail={pendingEmail}
            disabled={login.isPending}
            onPick={onPickDemo}
          />
        </Box>
      </Box>
    </Box>
  );
}
