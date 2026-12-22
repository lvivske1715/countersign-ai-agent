'use client';

import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { useState } from 'react';
import { type ApprovalView, useApprovals } from '@/api';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { StatCard } from '@/components/ui/StatCard';
import { usePermission } from '@/hooks/usePermission';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { ApprovalCard } from './ApprovalCard';

export function ApprovalsPage() {
  const [view, setView] = useState<ApprovalView>('pending');
  const canDecide = usePermission('approvals:decide');
  const approvals = useApprovals(view);
  const counts = approvals.data?.counts;

  return (
    <PageStack>
      <PageHeader
        kicker="Approvals"
        title="Actions waiting for a person"
        description={
          canDecide
            ? 'When the agent wants to create a task, book a slot or send an email, its run pauses here. Approve to run that exact call, or reject it with a note the agent can act on.'
            : 'When the agent wants to change data, its run pauses here until an operator or admin decides. You can follow along, but not decide.'
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard
            value={counts ? counts.pending : '–'}
            label="Waiting for a decision"
            color="var(--mui-palette-warning-main)"
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <StatCard
            value={counts ? counts.approved : '–'}
            label="Approved"
            color="var(--mui-palette-success-main)"
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <StatCard
            value={counts ? counts.rejected : '–'}
            label="Rejected"
            color="var(--mui-palette-error-main)"
          />
        </Grid>
      </Grid>

      <Card sx={{ overflow: 'visible' }}>
        <Box sx={{ px: 1, borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={view}
            onChange={(_, value: ApprovalView) => setView(value)}
            aria-label="Approvals"
          >
            <Tab value="pending" label={`Waiting${counts ? ` · ${counts.pending}` : ''}`} />
            <Tab value="decided" label="Recently decided" />
          </Tabs>
        </Box>

        <Box sx={{ p: { xs: 1.5, sm: 2.5 }, display: 'grid', gap: 2 }}>
          {approvals.isPending ? (
            Array.from({ length: 2 }, (_, i) => <Skeleton key={i} variant="rounded" height={220} />)
          ) : approvals.isError ? (
            <Alert severity="error">{getErrorMessage(approvals.error)}</Alert>
          ) : approvals.data.items.length ? (
            approvals.data.items.map((item) => <ApprovalCard key={item.step.id} item={item} />)
          ) : view === 'pending' ? (
            <EmptyState
              icon={<FactCheckOutlined />}
              title="Nothing is waiting"
              description="Runs that want to change data will pause here. This page refreshes on its own."
            />
          ) : (
            <EmptyState
              icon={<HistoryOutlined />}
              title="No decisions yet"
              description="Approved and rejected actions will be listed here, with who decided."
            />
          )}
        </Box>
      </Card>
    </PageStack>
  );
}
