'use client';

import ArrowForward from '@mui/icons-material/ArrowForward';
import BuildOutlined from '@mui/icons-material/BuildOutlined';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import NextLink from 'next/link';
import type { ApprovalItem } from '@/api';
import { JsonBlock } from '@/components/ui/JsonBlock';
import { timeAgo } from '@/lib/dates';
import { Disclosure, ReasonBlock } from '@/features/runs/components/StepParts';
import { runHref } from '@/features/runs/components/RunsTable';
import { formatUsd } from '@/features/runs/utils/format';
import { STEP_STATUS_META } from '@/features/runs/utils/runMeta';
import { TOOL_ICONS } from '@/features/tools/utils/toolMeta';
import { ApprovalActions } from './ApprovalActions';
import { DecisionNote } from './DecisionNote';

export function ApprovalCard({ item }: { item: ApprovalItem }) {
  const { step, run } = item;
  const Icon = (step.toolName && TOOL_ICONS[step.toolName]) || BuildOutlined;
  const pending = step.status === 'pending';
  const status = STEP_STATUS_META[step.status];

  return (
    <Card
      component="article"
      sx={(theme) => ({
        p: { xs: 2, sm: 2.5 },
        borderColor: pending
          ? theme.alpha((theme.vars || theme).palette.warning.main, 0.45)
          : 'divider',
      })}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
        <Box
          sx={(theme) => ({
            width: 34,
            height: 34,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            color: 'warning.main',
            bgcolor: theme.alpha((theme.vars || theme).palette.warning.main, 0.1),
            '& svg': { fontSize: 19 },
          })}
        >
          <Icon />
        </Box>
        <Typography variant="mono" sx={{ fontWeight: 600, fontSize: 14 }}>
          {step.toolName}
        </Typography>
        <Box sx={{ flex: 1 }} />
        {pending ? (
          <Typography variant="body2" color="text.secondary">
            Waiting since {timeAgo(step.createdAt)}
          </Typography>
        ) : (
          <Chip
            size="small"
            color={status.tone}
            label={step.status === 'ok' ? 'Approved · ran' : status.label}
            sx={{ height: 22, fontWeight: 600 }}
          />
        )}
      </Box>

      <Typography
        component="h3"
        sx={{ mt: 1.5, fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em' }}
      >
        {step.summary ?? step.toolName}
      </Typography>

      <ReasonBlock reason={step.reason} />

      <Box
        sx={{
          mt: 1.75,
          px: 1.5,
          py: 1.25,
          borderRadius: 2,
          bgcolor: 'background.sunken',
          border: 1,
          borderColor: 'divider',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2,
          rowGap: 0.5,
        }}
      >
        <Box sx={{ minWidth: 0, flex: '1 1 260px' }}>
          <Typography variant="caption" color="text.secondary">
            From a run started by {run.createdBy?.name ?? 'a former member'} ·{' '}
            {formatUsd(run.spentUsd)} of {formatUsd(run.spendLimitUsd)} spent
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap title={run.prompt}>
            “{run.prompt}”
          </Typography>
        </Box>
        <Link
          component={NextLink}
          href={runHref(run.id)}
          underline="hover"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 14 }}
        >
          Open run log <ArrowForward sx={{ fontSize: 16 }} />
        </Link>
      </Box>

      {step.decision && <DecisionNote decision={step.decision} />}
      {step.error && step.status !== 'rejected' && (
        <Typography variant="body2" color="error.main" sx={{ mt: 1 }}>
          {step.error.message}
        </Typography>
      )}

      <Disclosure label={step.output ? 'Input and result' : 'Exact input'}>
        <Box
          sx={{
            display: 'grid',
            gap: 1.25,
            gridTemplateColumns: { md: step.output ? '1fr 1fr' : '1fr' },
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary">
              Input
            </Typography>
            <JsonBlock value={step.input ?? {}} maxHeight={240} />
          </Box>
          {step.output !== null && (
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">
                Result
              </Typography>
              <JsonBlock value={step.output} maxHeight={240} />
            </Box>
          )}
        </Box>
      </Disclosure>

      {pending && (
        <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
          <ApprovalActions step={step} runId={run.id} />
        </Box>
      )}
    </Card>
  );
}
