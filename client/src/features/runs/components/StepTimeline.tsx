'use client';

import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined';
import BuildOutlined from '@mui/icons-material/BuildOutlined';
import ExpandMore from '@mui/icons-material/ExpandMore';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { type ReactNode, useState } from 'react';
import type { RunStep } from '@/api';
import { JsonBlock } from '@/components/ui/JsonBlock';
import { TOOL_ICONS } from '@/features/tools/utils/toolMeta';
import { formatDuration, formatTokens, formatUsd } from '../utils/format';
import { STEP_STATUS_META } from '../utils/runMeta';

type Tone = 'primary' | 'success' | 'warning' | 'error' | 'default';

const toneColor = (tone: Tone) => (tone === 'default' ? 'text.secondary' : `${tone}.main`);

function Rail({ icon, tone, last }: { icon: ReactNode; tone: Tone; last?: boolean }) {
  return (
    <Box sx={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
      {!last && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: 36,
            bottom: -8,
            width: '2px',
            borderRadius: 1,
            bgcolor: 'divider',
          }}
        />
      )}
      <Box
        sx={(theme) => ({
          position: 'relative',
          width: 34,
          height: 34,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          color: toneColor(tone),
          bgcolor: 'background.paper',
          border: 1,
          borderColor:
            tone === 'default'
              ? 'divider'
              : theme.alpha((theme.vars || theme).palette[tone].main, 0.45),
          '& svg': { fontSize: 18 },
        })}
      >
        {icon}
      </Box>
    </Box>
  );
}

function Meta({ children }: { children: ReactNode }) {
  return (
    <Typography variant="mono" color="text.secondary" sx={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
      {children}
    </Typography>
  );
}

function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ mt: 1.25 }}>
      <ButtonBase
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        sx={{
          gap: 0.5,
          px: 0.75,
          py: 0.25,
          ml: -0.75,
          borderRadius: 1.5,
          color: 'text.secondary',
          fontSize: 13,
          fontWeight: 600,
          '&:hover': { color: 'text.primary', bgcolor: 'action.hover' },
        }}
      >
        <ExpandMore
          sx={{
            fontSize: 18,
            transition: 'transform .2s',
            transform: open ? 'none' : 'rotate(-90deg)',
          }}
        />
        {label}
      </ButtonBase>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ pt: 1 }}>{children}</Box>
      </Collapse>
    </Box>
  );
}

function ModelStep({ step }: { step: RunStep }) {
  return (
    <Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, rowGap: 0.5 }}>
        <Typography variant="subtitle2">Claude · call {step.turn}</Typography>
        <Box sx={{ flex: 1 }} />
        <Meta>
          {formatTokens(step.inputTokens + step.cacheReadTokens + step.cacheWriteTokens)} in ·{' '}
          {formatTokens(step.outputTokens)} out
        </Meta>
        <Meta>{formatDuration(step.durationMs)}</Meta>
        <Chip
          size="small"
          variant="outlined"
          label={formatUsd(step.costUsd)}
          sx={{ fontFamily: 'var(--font-geist-mono), monospace', height: 22 }}
        />
      </Box>
      {step.text && (
        <Typography
          variant="body2"
          sx={{ mt: 0.75, whiteSpace: 'pre-wrap', color: 'text.secondary' }}
        >
          {step.text}
        </Typography>
      )}
      {step.thinking && (
        <Disclosure label="Reasoning summary">
          <Typography
            variant="body2"
            sx={{
              pl: 1.5,
              borderLeft: 2,
              borderColor: 'divider',
              color: 'text.secondary',
              whiteSpace: 'pre-wrap',
            }}
          >
            {step.thinking}
          </Typography>
        </Disclosure>
      )}
      {step.cacheReadTokens > 0 && (
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.75 }}>
          {formatTokens(step.cacheReadTokens)} tokens read from the prompt cache
        </Typography>
      )}
    </Box>
  );
}

function ToolStep({ step }: { step: RunStep }) {
  const status = STEP_STATUS_META[step.status];
  const write = step.toolKind === 'write';

  return (
    <Box
      sx={(theme) => ({
        p: 2,
        mt: -0.5,
        borderRadius: 2.5,
        border: 1,
        borderColor:
          step.status === 'pending'
            ? theme.alpha((theme.vars || theme).palette.warning.main, 0.5)
            : 'divider',
        bgcolor:
          step.status === 'pending'
            ? theme.alpha((theme.vars || theme).palette.warning.main, 0.06)
            : 'background.paper',
      })}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, rowGap: 0.75 }}>
        <Typography variant="mono" sx={{ fontWeight: 600, fontSize: 14, color: 'text.primary' }}>
          {step.toolName}
        </Typography>
        {step.toolKind && (
          <Chip
            size="small"
            variant="outlined"
            color={write ? 'warning' : 'success'}
            label={write ? 'Changes data' : 'Read-only'}
            sx={{ height: 22 }}
          />
        )}
        <Box sx={{ flex: 1 }} />
        {step.durationMs > 0 && <Meta>{formatDuration(step.durationMs)}</Meta>}
        <Chip
          size="small"
          color={status.tone}
          label={status.label}
          sx={{ height: 22, fontWeight: 600 }}
        />
      </Box>

      {step.summary && (
        <Typography variant="body2" sx={{ mt: 1, fontWeight: 500 }}>
          {step.summary}
        </Typography>
      )}

      <Box
        sx={{
          mt: 1.25,
          pl: 1.5,
          py: 0.25,
          borderLeft: 3,
          borderColor: 'primary.main',
        }}
      >
        <Typography variant="kicker" color="text.secondary" sx={{ fontSize: 10.5 }}>
          Why
        </Typography>
        <Typography variant="body2" sx={{ fontStyle: step.reason ? 'normal' : 'italic' }}>
          {step.reason ?? 'The model gave no reason for this call.'}
        </Typography>
      </Box>

      {step.status === 'pending' && (
        <Alert severity="warning" variant="outlined" sx={{ mt: 1.5, bgcolor: 'transparent' }}>
          The run is paused here. Nothing has changed yet: this call runs only after a person
          approves it.
        </Alert>
      )}
      {step.error && (
        <Alert severity={step.status === 'denied' ? 'error' : 'warning'} sx={{ mt: 1.5 }}>
          <Box
            component="span"
            sx={{
              display: { xs: 'block', sm: 'inline' },
              fontFamily: 'var(--font-geist-mono), monospace',
              fontSize: 12,
              mr: 1,
              wordBreak: 'break-all',
            }}
          >
            {step.error.code}
          </Box>
          {step.error.message}
          {step.status !== 'skipped' && ' The model was told, and could adjust.'}
        </Alert>
      )}

      <Disclosure label={step.output ? 'Input and result' : 'Input'}>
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
            <JsonBlock value={step.input ?? {}} maxHeight={260} />
          </Box>
          {step.output !== null && (
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">
                Result sent back to the model
              </Typography>
              <JsonBlock value={step.output} maxHeight={260} />
            </Box>
          )}
        </Box>
      </Disclosure>
    </Box>
  );
}

function NoticeStep({ step }: { step: RunStep }) {
  return (
    <Box>
      <Typography variant="subtitle2">Run stopped</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {step.text}
      </Typography>
    </Box>
  );
}

function stepVisual(step: RunStep): { icon: ReactNode; tone: Tone } {
  if (step.kind === 'model') {
    return { icon: <AutoAwesomeOutlined />, tone: step.status === 'ok' ? 'primary' : 'error' };
  }

  if (step.kind === 'notice') {
    return { icon: <FlagOutlined />, tone: 'error' };
  }

  const Icon = (step.toolName && TOOL_ICONS[step.toolName]) || BuildOutlined;

  return { icon: <Icon />, tone: STEP_STATUS_META[step.status].tone };
}

/** The run log: every model call and tool call in order, each with its reason and its cost. */
export function StepTimeline({ steps, working }: { steps: RunStep[]; working: boolean }) {
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 2 }}>
      {steps.map((step, index) => {
        const { icon, tone } = stepVisual(step);

        return (
          <Box
            component="li"
            key={step.id}
            sx={{
              display: 'grid',
              gridTemplateColumns: '34px minmax(0, 1fr)',
              columnGap: 2,
              animation: 'stepIn .35s cubic-bezier(.2,.8,.2,1) both',
              '@keyframes stepIn': { from: { opacity: 0, transform: 'translateY(6px)' } },
            }}
          >
            <Rail icon={icon} tone={tone} last={index === steps.length - 1 && !working} />
            <Box sx={{ pt: step.kind === 'tool' ? 0 : 0.75, minWidth: 0 }}>
              {step.kind === 'model' && <ModelStep step={step} />}
              {step.kind === 'tool' && <ToolStep step={step} />}
              {step.kind === 'notice' && <NoticeStep step={step} />}
            </Box>
          </Box>
        );
      })}
      {working && (
        <Box
          component="li"
          sx={{ display: 'grid', gridTemplateColumns: '34px minmax(0, 1fr)', columnGap: 2 }}
        >
          <Rail icon={<AutoAwesomeOutlined />} tone="primary" last />
          <Box sx={{ pt: 0.75 }}>
            <Typography variant="subtitle2">
              {steps.length ? 'Claude is working…' : 'Starting the run…'}
            </Typography>
            <LinearProgress sx={{ mt: 1.25, maxWidth: 260, height: 3, borderRadius: 99 }} />
          </Box>
        </Box>
      )}
    </Box>
  );
}
