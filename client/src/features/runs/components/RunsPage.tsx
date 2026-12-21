'use client';

import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Link from 'next/link';
import { useState } from 'react';
import { type RunStatus, useRuns } from '@/api';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { StatCard } from '@/components/ui/StatCard';
import { Links } from '@/config/paths';
import { usePermission } from '@/hooks/usePermission';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { formatUsd } from '../utils/format';
import { RUN_STATUS_META, RUN_STATUS_ORDER } from '../utils/runMeta';
import { RunsTable } from './RunsTable';

type Filter = RunStatus | 'all';

export function RunsPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [mine, setMine] = useState(false);
  const canStart = usePermission('runs:create');
  const runs = useRuns({ status: filter === 'all' ? undefined : filter, mine: mine || undefined });

  const stats = runs.data?.stats;
  const count = (status: RunStatus) => stats?.byStatus[status] ?? 0;

  return (
    <PageStack>
      <PageHeader
        kicker="Run log"
        title="Every run, step by step"
        description="Each run records which tools the agent called, with what input, what came back, and the reason it gave. Costs are counted from the API’s own token usage."
        actions={
          canStart && (
            <Button
              component={Link}
              href={Links.agent.index}
              variant="contained"
              startIcon={<PlayArrowRounded />}
            >
              New run
            </Button>
          )
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard value={stats ? stats.total : '–'} label="Runs in this workspace" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            value={stats ? count('completed') : '–'}
            label="Completed"
            color="var(--mui-palette-success-main)"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            value={stats ? count('awaiting_approval') : '–'}
            label="Waiting for approval"
            color="var(--mui-palette-warning-main)"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard value={stats ? formatUsd(stats.spentUsd) : '–'} label="Spent on model calls" />
        </Grid>
      </Grid>

      <Card>
        <Box
          sx={{
            px: 1,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Tabs
            value={filter}
            onChange={(_, value: Filter) => setFilter(value)}
            variant="scrollable"
            allowScrollButtonsMobile
            aria-label="Filter runs by status"
          >
            <Tab value="all" label="All" />
            {RUN_STATUS_ORDER.map((status) => (
              <Tab
                key={status}
                value={status}
                label={`${RUN_STATUS_META[status].label}${stats ? ` · ${count(status)}` : ''}`}
              />
            ))}
          </Tabs>
          <FormControlLabel
            control={<Switch size="small" checked={mine} onChange={(_, value) => setMine(value)} />}
            label="Only mine"
            sx={{ mx: 1.5, '& .MuiFormControlLabel-label': { fontSize: 14 } }}
          />
        </Box>

        {runs.isPending ? (
          <Box sx={{ p: 2.5, display: 'grid', gap: 1.5 }}>
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={52} />
            ))}
          </Box>
        ) : runs.isError ? (
          <Alert severity="error" sx={{ m: 2.5 }}>
            {getErrorMessage(runs.error)}
          </Alert>
        ) : runs.data.runs.length ? (
          <RunsTable runs={runs.data.runs} />
        ) : (
          <EmptyState
            icon={<HistoryOutlined />}
            title={filter === 'all' && !mine ? 'No runs yet' : 'No runs match this filter'}
            description={
              filter === 'all' && !mine
                ? canStart
                  ? 'Start one from the agent console. Its log will appear here as it works.'
                  : 'When someone starts a run, its log will appear here.'
                : 'Try another status, or show everyone’s runs.'
            }
          />
        )}
      </Card>
    </PageStack>
  );
}
