'use client';

import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import type { Run } from '@/api';
import { Links } from '@/config/paths';
import { TOOL_ICONS } from '@/features/tools/utils/toolMeta';
import { timeAgo } from '@/lib/dates';
import { RunStatusChip } from './RunStatusChip';
import { SpendMeter } from './SpendMeter';

export const runHref = (id: string) => `${Links.runs.index}/${id}`;

/** Runs as rows; the whole row opens the run's log. */
export function RunsTable({ runs }: { runs: Run[] }) {
  const router = useRouter();

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table sx={{ minWidth: 760 }}>
        <TableHead>
          <TableRow>
            <TableCell>Task</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Tools used</TableCell>
            <TableCell sx={{ width: 170 }}>Spend</TableCell>
            <TableCell align="right">Started</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {runs.map((run) => (
            <TableRow
              key={run.id}
              hover
              tabIndex={0}
              role="link"
              aria-label={`Open run: ${run.prompt}`}
              onClick={() => router.push(runHref(run.id))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  router.push(runHref(run.id));
                }
              }}
              sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
            >
              <TableCell sx={{ maxWidth: 420 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                  {run.prompt}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {run.createdBy?.name ?? 'Former member'} · {run.modelTurns} model call
                  {run.modelTurns === 1 ? '' : 's'}
                </Typography>
              </TableCell>
              <TableCell>
                <RunStatusChip status={run.status} />
              </TableCell>
              <TableCell>
                <ToolCount run={run} />
              </TableCell>
              <TableCell>
                <SpendMeter
                  spent={run.spentUsd}
                  limit={run.spendLimitUsd}
                  stopped={run.status === 'budget_exceeded'}
                  compact
                />
              </TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                {timeAgo(run.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

function ToolCount({ run }: { run: Run }) {
  if (!run.toolCalls) {
    return (
      <Typography variant="body2" color="text.disabled">
        None
      </Typography>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box sx={{ display: 'flex', color: 'text.secondary' }}>
        {run.toolsUsed.slice(0, 4).map((name) => {
          const Icon = TOOL_ICONS[name];

          return Icon ? (
            <Tooltip key={name} title={name}>
              <Icon sx={{ fontSize: 17, mr: 0.25 }} />
            </Tooltip>
          ) : null;
        })}
      </Box>
      <Typography variant="body2">
        {run.toolCalls} call{run.toolCalls === 1 ? '' : 's'}
      </Typography>
    </Box>
  );
}
