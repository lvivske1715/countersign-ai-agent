'use client';

import ChevronRight from '@mui/icons-material/ChevronRight';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useRuns } from '@/api';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionCard } from '@/components/ui/SectionCard';
import { Links } from '@/config/paths';
import { RunStatusChip } from '@/features/runs/components/RunStatusChip';
import { runHref } from '@/features/runs/components/RunsTable';
import { formatUsd } from '@/features/runs/utils/format';
import { timeAgo } from '@/lib/dates';

export function RecentRuns() {
  const runs = useRuns({ mine: true, limit: 5 });

  return (
    <SectionCard
      kicker="Your recent runs"
      title="Pick up where you left off"
      action={
        <Button component={Link} href={Links.runs.index} size="small" endIcon={<ChevronRight />}>
          Run log
        </Button>
      }
      flush
      fill={false}
    >
      {runs.isPending ? (
        <Box sx={{ p: 2.5, display: 'grid', gap: 1 }}>
          <Skeleton variant="rounded" height={44} />
          <Skeleton variant="rounded" height={44} />
        </Box>
      ) : !runs.data?.runs.length ? (
        <EmptyState
          icon={<HistoryOutlined />}
          title="You haven’t started a run yet"
          description="Your runs appear here, with their status and what they cost."
        />
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {runs.data.runs.map((run) => (
            <Box
              component="li"
              key={run.id}
              sx={{ '&:not(:last-child)': { borderBottom: 1, borderColor: 'divider' } }}
            >
              <ButtonBase
                component={Link}
                href={runHref(run.id)}
                sx={{
                  width: '100%',
                  px: 2.5,
                  py: 1.5,
                  display: 'flex',
                  gap: 2,
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                    {run.prompt}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {timeAgo(run.createdAt)} · {formatUsd(run.spentUsd)}
                  </Typography>
                </Box>
                <RunStatusChip status={run.status} />
              </ButtonBase>
            </Box>
          ))}
        </Box>
      )}
    </SectionCard>
  );
}
