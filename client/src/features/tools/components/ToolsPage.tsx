'use client';

import LockOutlined from '@mui/icons-material/LockOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { type Tool, type ToolKind, useTools } from '@/api';
import { usePermission } from '@/hooks/usePermission';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { KIND_META } from '../utils/toolMeta';
import { ToolAccessDialog } from './ToolAccessDialog';
import { ToolCard } from './ToolCard';
import { ToolTester } from './ToolTester';

function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <Card sx={{ px: 2.5, py: 2, height: '100%' }}>
      <Typography
        sx={{ fontSize: 28, fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.1, color }}
      >
        {value}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        {label}
      </Typography>
    </Card>
  );
}

function KindSection({
  kind,
  tools,
  children,
}: {
  kind: ToolKind;
  tools: Tool[];
  children: (tool: Tool) => React.ReactNode;
}) {
  const meta = KIND_META[kind];
  const Icon = kind === 'write' ? LockOutlined : VisibilityOutlined;

  return (
    <Box component="section" aria-labelledby={`kind-${kind}`}>
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', mb: 2 }}>
        <Icon sx={{ mt: 0.4, fontSize: 20, color: `${meta.color}.main` }} />
        <Box>
          <Typography id={`kind-${kind}`} variant="h6" component="h2">
            {meta.heading}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 680 }}>
            {meta.caption}
          </Typography>
        </Box>
      </Box>
      <Grid container spacing={2}>
        {tools.map((tool) => (
          <Grid key={tool.name} size={{ xs: 12, lg: 6, xl: 4 }}>
            {children(tool)}
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

export function ToolsPage() {
  const tools = useTools();
  const canTest = usePermission('runs:create');
  const canManage = usePermission('tools:manage');
  const [testing, setTesting] = useState<string | null>(null);
  const [managing, setManaging] = useState<string | null>(null);

  const list = tools.data ?? [];
  const find = (name: string | null) => list.find((t) => t.name === name) ?? null;
  const available = list.filter((t) => t.access.allowed).length;

  const card = (tool: Tool) => (
    <ToolCard
      tool={tool}
      canTest={canTest}
      canManage={canManage}
      onTest={() => setTesting(tool.name)}
      onManage={() => setManaging(tool.name)}
    />
  );

  return (
    <PageStack>
      <PageHeader
        kicker="Tools & access"
        title="What the agent can do"
        description="The agent acts only through these tools. Every call is checked on the server against the caller’s current role and this workspace’s settings, and every tool that changes data waits for a person to approve it."
      />

      {tools.isPending ? (
        <Grid container spacing={2}>
          {Array.from({ length: 6 }, (_, i) => (
            <Grid key={i} size={{ xs: 12, lg: 6, xl: 4 }}>
              <Skeleton variant="rounded" height={230} />
            </Grid>
          ))}
        </Grid>
      ) : tools.isError ? (
        <Alert severity="error">{getErrorMessage(tools.error)}</Alert>
      ) : (
        <>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat value={String(list.length)} label="Tools available to the agent" />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat
                value={String(list.filter((t) => t.kind === 'read').length)}
                label="Read-only"
                color="var(--mui-palette-success-main)"
              />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat
                value={String(list.filter((t) => t.requiresApproval).length)}
                label="Need a person’s approval"
                color="var(--mui-palette-warning-main)"
              />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat value={`${available}/${list.length}`} label="You may use" />
            </Grid>
          </Grid>

          {!canTest && (
            <Alert severity="info">
              You can see how tools are set up, but your role can’t call them: calling a tool needs
              the “Start agent runs” permission.
            </Alert>
          )}

          <KindSection kind="read" tools={list.filter((t) => t.kind === 'read')}>
            {card}
          </KindSection>
          <KindSection kind="write" tools={list.filter((t) => t.kind === 'write')}>
            {card}
          </KindSection>
        </>
      )}

      <ToolTester tool={find(testing)} onClose={() => setTesting(null)} />
      <ToolAccessDialog tool={find(managing)} onClose={() => setManaging(null)} />
    </PageStack>
  );
}
