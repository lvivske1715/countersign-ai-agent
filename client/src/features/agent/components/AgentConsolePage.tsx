'use client';

import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import KeyOffOutlined from '@mui/icons-material/KeyOffOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { useAgentConfig, useSession, useStartRun, useTools } from '@/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { SectionCard } from '@/components/ui/SectionCard';
import { usePermission } from '@/hooks/usePermission';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { runHref } from '@/features/runs/components/RunsTable';
import { formatUsd } from '@/features/runs/utils/format';
import { TOOL_ICONS } from '@/features/tools/utils/toolMeta';
import { examplePrompts } from '../utils/examplePrompts';
import { HowItWorks } from './HowItWorks';
import { RecentRuns } from './RecentRuns';
import { SpendCapDialog } from './SpendCapDialog';

/** $4, $20, $0.20: whole dollars stay whole, cents keep two places. */
const formatRate = (usd: number) => (Number.isInteger(usd) ? `$${usd}` : `$${usd.toFixed(2)}`);

const PRESETS = [0.1, 0.25, 0.5, 1, 2, 5];

/** The limits offered for a run: presets up to the workspace cap, plus the cap itself. */
function limitOptions(cap: number) {
  const options = PRESETS.filter((value) => value < cap);

  return [...options.slice(-3), cap];
}

function ToolChips() {
  const tools = useTools();

  if (tools.isPending) {
    return <Skeleton variant="rounded" height={32} />;
  }

  const allowed = (tools.data ?? []).filter((tool) => tool.access.allowed);

  if (!allowed.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        No tools are available to your role.
      </Typography>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {allowed.map((tool) => {
        const Icon = TOOL_ICONS[tool.name];

        return (
          <Tooltip
            key={tool.name}
            title={tool.requiresApproval ? 'Changes data: pauses for approval' : 'Read-only'}
          >
            <Chip
              icon={Icon ? <Icon /> : undefined}
              label={tool.title}
              variant="outlined"
              color={tool.requiresApproval ? 'warning' : 'default'}
              sx={{ '& .MuiChip-icon': { fontSize: 17 } }}
            />
          </Tooltip>
        );
      })}
    </Box>
  );
}

export function AgentConsolePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const config = useAgentConfig();
  const start = useStartRun();
  const canStart = usePermission('runs:create');
  const canSetCap = usePermission('budget:manage');
  const [prompt, setPrompt] = useState('');
  const [chosenLimit, setChosenLimit] = useState<number | null>(null);
  const [editingCap, setEditingCap] = useState(false);

  const cap = config.data?.spendCapUsd ?? session?.workspace.runSpendCapUsd ?? 0.5;
  const options = limitOptions(cap);
  // A choice above a cap an admin has since lowered falls back to the cap.
  const limit = chosenLimit !== null && chosenLimit <= cap ? chosenLimit : cap;
  const maxLength = config.data?.promptMaxLength ?? 2000;
  const configured = config.data?.configured ?? true;
  const disabled = !canStart || !configured;
  const trimmed = prompt.trim();

  const submit = (event?: FormEvent) => {
    event?.preventDefault();

    if (disabled || trimmed.length < 3 || start.isPending) {
      return;
    }

    start.mutate(
      { prompt: trimmed, spendLimitUsd: limit },
      { onSuccess: ({ run }) => router.push(runHref(run.id)) },
    );
  };

  return (
    <PageStack>
      <PageHeader
        kicker="Agent console"
        title="Give the agent a task"
        description="Describe what you need in plain words. The agent looks things up with read-only tools, and every action that would change data waits for a person to approve it."
      />

      {!configured && (
        <Alert severity="warning" icon={<KeyOffOutlined />}>
          <AlertTitle>The agent isn’t connected to Claude yet</AlertTitle>
          Set <code>ANTHROPIC_API_KEY</code> in <code>backend/.env</code> and restart the API.
          Tools, run logs and permissions all work without it.
        </Alert>
      )}
      {!canStart && (
        <Alert severity="info">
          Your role can read run logs but can’t start runs. An operator or admin can.
        </Alert>
      )}

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }} sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}>
          <Card
            component="form"
            onSubmit={submit}
            sx={(theme) => ({
              p: { xs: 2, sm: 2.5 },
              transition: 'border-color .2s, box-shadow .2s',
              '&:focus-within': {
                borderColor: 'primary.main',
                boxShadow: `0 0 0 4px ${theme.alpha((theme.vars || theme).palette.primary.main, 0.12)}`,
              },
            })}
          >
            <TextField
              multiline
              minRows={4}
              maxRows={12}
              fullWidth
              variant="standard"
              placeholder="e.g. Book Olivia Bennett for a cleaning this week and remind me to call her the day before."
              value={prompt}
              onChange={(event) => setPrompt(event.target.value.slice(0, maxLength))}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  submit();
                }
              }}
              disabled={disabled}
              slotProps={{
                input: { disableUnderline: true, sx: { fontSize: 17, lineHeight: 1.6 } },
                htmlInput: { 'aria-label': 'Task for the agent', maxLength },
              }}
            />

            {canStart && session && (
              <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {examplePrompts(session.workspace.slug).map((example) => (
                  <Chip
                    key={example}
                    icon={<AutoAwesomeOutlined />}
                    label={example}
                    onClick={() => setPrompt(example)}
                    disabled={disabled}
                    variant="outlined"
                    sx={{
                      maxWidth: '100%',
                      height: 'auto',
                      py: 0.5,
                      '& .MuiChip-label': { whiteSpace: 'normal', textAlign: 'left' },
                      '& .MuiChip-icon': { fontSize: 16, color: 'primary.main' },
                    }}
                  />
                ))}
              </Box>
            )}

            <Box
              sx={{
                mt: 2.5,
                pt: 2,
                borderTop: 1,
                borderColor: 'divider',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                <Typography variant="body2" color="text.secondary" id="limit-label">
                  Spend limit
                </Typography>
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={limit}
                  onChange={(_, value: number | null) => value !== null && setChosenLimit(value)}
                  aria-labelledby="limit-label"
                  disabled={disabled}
                >
                  {options.map((value) => (
                    <ToggleButton
                      key={value}
                      value={value}
                      sx={{ px: 1.5, fontFamily: 'var(--font-geist-mono), monospace' }}
                    >
                      {formatUsd(value)}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Typography
                  variant="caption"
                  color="text.disabled"
                  sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                  {prompt.length}/{maxLength} · ⌘↵ to start
                </Typography>
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  startIcon={<PlayArrowRounded />}
                  disabled={disabled || trimmed.length < 3}
                  loading={start.isPending}
                >
                  Start run
                </Button>
              </Box>
            </Box>

            {start.isError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {getErrorMessage(start.error)}
              </Alert>
            )}
          </Card>

          <SectionCard
            kicker="Toolbox"
            title="Tools this run can use"
            description="Only the tools your role is allowed. The server checks your role again before every single call."
            fill={false}
          >
            <ToolChips />
          </SectionCard>

          <RecentRuns />
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}>
          <SectionCard
            kicker="Spending"
            title={`Up to ${formatUsd(cap)} per run`}
            description="Costs come from the API’s token counts. Before each model call the server checks what’s left, and caps the reply at what the remainder can pay for."
            action={
              canSetCap && (
                <Tooltip title="Change the cap">
                  <Button
                    size="small"
                    variant="outlined"
                    color="inherit"
                    startIcon={<EditOutlined />}
                    onClick={() => setEditingCap(true)}
                    sx={{ flexShrink: 0 }}
                  >
                    Cap
                  </Button>
                </Tooltip>
              )
            }
            fill={false}
          >
            {config.data ? (
              <Box
                component="dl"
                sx={{
                  m: 0,
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr',
                  gap: 1,
                  columnGap: 2,
                }}
              >
                {[
                  ['Model', config.data.model],
                  ['Input', `${formatRate(config.data.price.input)} / M tokens`],
                  ['Output', `${formatRate(config.data.price.output)} / M tokens`],
                  ['Cache reads', `${formatRate(config.data.price.cacheRead)} / M tokens`],
                  ['Model calls', `at most ${config.data.maxModelTurns} per run`],
                ].map(([term, detail]) => (
                  <Box key={term} sx={{ display: 'contents' }}>
                    <Typography component="dt" variant="body2" color="text.secondary">
                      {term}
                    </Typography>
                    <Typography
                      component="dd"
                      variant="mono"
                      sx={{ m: 0, textAlign: 'right', color: 'text.primary' }}
                    >
                      {detail}
                    </Typography>
                  </Box>
                ))}
              </Box>
            ) : (
              <Skeleton variant="rounded" height={120} />
            )}
          </SectionCard>

          <HowItWorks />
        </Grid>
      </Grid>

      {config.data && (
        <SpendCapDialog
          open={editingCap}
          current={cap}
          min={config.data.minLimitUsd}
          max={config.data.maxCapUsd}
          onClose={() => setEditingCap(false)}
        />
      )}
    </PageStack>
  );
}
