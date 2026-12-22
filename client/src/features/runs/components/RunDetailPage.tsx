'use client';

import ArrowBack from '@mui/icons-material/ArrowBack';
import FormatQuoteRounded from '@mui/icons-material/FormatQuoteRounded';
import StopCircleOutlined from '@mui/icons-material/StopCircleOutlined';
import TaskAltOutlined from '@mui/icons-material/TaskAltOutlined';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError, type Run, type RunStep, useCancelRun, useRun } from '@/api';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageStack } from '@/components/ui/PageStack';
import { SectionCard } from '@/components/ui/SectionCard';
import { Links } from '@/config/paths';
import { usePermission } from '@/hooks/usePermission';
import { useWorkspaceTimezone } from '@/hooks/useWorkspaceTimezone';
import { formatInZone } from '@/lib/dates';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { formatTokens, runDuration } from '../utils/format';
import { isActive, RUN_STATUS_META } from '../utils/runMeta';
import { RunStatusChip } from './RunStatusChip';
import { SpendMeter } from './SpendMeter';
import { StepTimeline } from './StepTimeline';

/** Re-renders every second while the run is live, so its duration keeps counting. */
function useTicker(active: boolean) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }

    const id = setInterval(() => setTick((tick) => tick + 1), 1_000);

    return () => clearInterval(id);
  }, [active]);
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 600, fontSize: 18, letterSpacing: '-0.01em' }}>
        {value}
      </Typography>
    </Box>
  );
}

function Outcome({ run, steps }: { run: Run; steps: RunStep[] }) {
  if (run.status === 'completed') {
    return (
      <Card
        sx={(theme) => ({
          p: 2.5,
          borderColor: theme.alpha((theme.vars || theme).palette.success.main, 0.4),
        })}
      >
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', color: 'success.main' }}>
          <TaskAltOutlined fontSize="small" />
          <Typography variant="kicker">Agent’s summary</Typography>
        </Box>
        <Typography sx={{ mt: 1.25, whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
          {run.finalText || 'The agent finished without writing a summary.'}
        </Typography>
      </Card>
    );
  }

  if (run.status === 'awaiting_approval') {
    const pending = steps.filter((step) => step.status === 'pending').length;

    return (
      <Alert severity="warning">
        <AlertTitle>
          Waiting for approval on {pending} action{pending === 1 ? '' : 's'}
        </AlertTitle>
        The agent asked to change data. The run stays paused, and nothing changes, until a person
        with the “Approve or reject actions” permission decides on each action below. Once all are
        decided, the agent carries on with the results.
      </Alert>
    );
  }

  if (run.error && run.status !== 'running') {
    return (
      <Alert severity={run.status === 'cancelled' ? 'info' : 'error'}>
        <AlertTitle>{RUN_STATUS_META[run.status].label}</AlertTitle>
        {run.error.message}
      </Alert>
    );
  }

  return null;
}

export function RunDetailPage({ id }: { id: string }) {
  const query = useRun(id);
  const cancel = useCancelRun();
  const canCancel = usePermission('runs:cancel');
  const timezone = useWorkspaceTimezone();
  const [confirming, setConfirming] = useState(false);

  const run = query.data?.run;
  const steps = query.data?.steps ?? [];

  useTicker(run?.status === 'running');

  const back = (
    <Button
      component={Link}
      href={Links.runs.index}
      startIcon={<ArrowBack />}
      color="inherit"
      sx={{ justifySelf: 'start', color: 'text.secondary', ml: -1 }}
    >
      Run log
    </Button>
  );

  if (query.isPending) {
    return (
      <PageStack gap={3}>
        {back}
        <Skeleton variant="rounded" height={160} />
        <Skeleton variant="rounded" height={420} />
      </PageStack>
    );
  }

  if (!run) {
    const missing = query.error instanceof ApiError && query.error.status === 404;

    return (
      <PageStack gap={3}>
        {back}
        <Alert severity={missing ? 'info' : 'error'}>
          {missing ? 'This run doesn’t exist in your workspace.' : getErrorMessage(query.error)}
        </Alert>
      </PageStack>
    );
  }

  const working = run.status === 'running';
  const totalTokens =
    run.inputTokens + run.outputTokens + run.cacheReadTokens + run.cacheWriteTokens;

  return (
    <PageStack gap={3}>
      {back}

      <Card sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <RunStatusChip status={run.status} size="medium" />
            <Typography variant="body2" color="text.secondary">
              Started by {run.createdBy?.name ?? 'a former member'} ·{' '}
              {formatInZone(run.createdAt, timezone, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Typography>
          </Box>
          {canCancel && isActive(run.status) && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<StopCircleOutlined />}
              onClick={() => setConfirming(true)}
            >
              Cancel run
            </Button>
          )}
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, mt: 2.5 }}>
          <FormatQuoteRounded sx={{ color: 'primary.main', fontSize: 28, mt: -0.25 }} />
          <Typography
            component="h1"
            sx={{ fontSize: { xs: 19, sm: 22 }, fontWeight: 600, letterSpacing: '-0.015em' }}
          >
            {run.prompt}
          </Typography>
        </Box>

        <Grid container spacing={3} sx={{ mt: 1.5, alignItems: 'flex-end' }}>
          <Grid size={{ xs: 12, md: 5 }}>
            <SpendMeter
              spent={run.spentUsd}
              limit={run.spendLimitUsd}
              stopped={run.status === 'budget_exceeded'}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 'grow' }}>
            <Figure label="Model calls" value={String(run.modelTurns)} />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 'grow' }}>
            <Figure label="Tool calls" value={String(run.toolCalls)} />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 'grow' }}>
            <Figure label="Tokens" value={formatTokens(totalTokens)} />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 'grow' }}>
            <Figure label="Duration" value={runDuration(run.createdAt, run.finishedAt)} />
          </Grid>
        </Grid>
      </Card>

      <Outcome run={run} steps={steps} />

      <SectionCard
        kicker="Step-by-step log"
        title="What the agent did, and why"
        description={`Every model call and tool call in order. Tool calls show the reason the model gave, and the server’s permission check ran before each one. Model: ${run.model}.`}
        fill={false}
      >
        {steps.length || working ? (
          <StepTimeline
            steps={steps}
            working={working}
            runId={run.id}
            paused={run.status === 'awaiting_approval'}
          />
        ) : (
          <Typography variant="body2" color="text.secondary">
            No steps were recorded.
          </Typography>
        )}
      </SectionCard>

      <ConfirmDialog
        open={confirming}
        title="Cancel this run?"
        description={
          run.status === 'awaiting_approval'
            ? 'The pending action is dropped and nothing changes. The run can’t be resumed.'
            : 'The agent stops straight away, including any model call in progress. Nothing it already looked up is undone, because reads change nothing.'
        }
        confirmLabel="Cancel run"
        tone="error"
        loading={cancel.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => cancel.mutate(run.id, { onSettled: () => setConfirming(false) })}
      />
      {cancel.isError && <Alert severity="error">{getErrorMessage(cancel.error)}</Alert>}
    </PageStack>
  );
}
