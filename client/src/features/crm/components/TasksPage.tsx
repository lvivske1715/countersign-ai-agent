'use client';

import CheckCircle from '@mui/icons-material/CheckCircle';
import ChecklistOutlined from '@mui/icons-material/ChecklistOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { SectionCard } from '@/components/ui/SectionCard';
import { SourceChip } from '@/components/ui/SourceChip';
import { type Task, type TaskPriority, type TaskStatus, useTasks } from '@/api';
import { useWorkspaceTimezone } from '@/hooks/useWorkspaceTimezone';
import { daysFromToday, relativeDay } from '@/lib/dates';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { DataNotice } from './DataNotice';

type Filter = TaskStatus | 'all';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
  { value: 'all', label: 'All' },
];

const PRIORITY: Record<TaskPriority, { label: string; color: 'error' | 'default' }> = {
  high: { label: 'High', color: 'error' },
  normal: { label: 'Normal', color: 'default' },
  low: { label: 'Low', color: 'default' },
};

function DueChip({ task, timeZone }: { task: Task; timeZone: string }) {
  if (!task.dueDate) {
    return null;
  }

  const diff = daysFromToday(task.dueDate, timeZone);
  const urgent = task.status === 'open' && diff <= 0;

  return (
    <Chip
      size="small"
      variant={urgent ? 'filled' : 'outlined'}
      color={urgent ? (diff < 0 ? 'error' : 'warning') : 'default'}
      label={relativeDay(task.dueDate, timeZone)}
    />
  );
}

function TaskRow({ task, timeZone }: { task: Task; timeZone: string }) {
  const done = task.status === 'done';

  return (
    <Box
      component="li"
      sx={{
        px: 2.5,
        py: 1.75,
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-start',
        borderTop: 1,
        borderColor: 'divider',
        '&:first-of-type': { borderTop: 0 },
      }}
    >
      {done ? (
        <CheckCircle aria-label="Done" sx={{ mt: 0.25, fontSize: 20, color: 'success.main' }} />
      ) : (
        <RadioButtonUnchecked
          aria-label="Open"
          sx={{ mt: 0.25, fontSize: 20, color: 'text.disabled' }}
        />
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            color: done ? 'text.secondary' : 'text.primary',
            textDecoration: done ? 'line-through' : 'none',
          }}
        >
          {task.title}
        </Typography>
        <Box
          sx={{
            mt: 0.5,
            display: 'flex',
            gap: 1,
            alignItems: 'center',
            flexWrap: 'wrap',
            color: 'text.secondary',
          }}
        >
          {task.contact && (
            <Box sx={{ display: 'inline-flex', gap: 0.5, alignItems: 'center' }}>
              <PersonOutlined sx={{ fontSize: 15 }} />
              <Typography variant="body2" sx={{ fontSize: 13 }}>
                {task.contact.name}
              </Typography>
            </Box>
          )}
          {task.notes && (
            <Typography variant="body2" sx={{ fontSize: 13 }} noWrap>
              {task.notes}
            </Typography>
          )}
        </Box>
      </Box>
      <Box
        sx={{
          display: 'flex',
          gap: 0.75,
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
        }}
      >
        <DueChip task={task} timeZone={timeZone} />
        {task.priority !== 'normal' && (
          <Chip
            size="small"
            variant="outlined"
            color={PRIORITY[task.priority].color}
            label={PRIORITY[task.priority].label}
          />
        )}
        <SourceChip source={task.source} />
      </Box>
    </Box>
  );
}

export function TasksPage() {
  const [filter, setFilter] = useState<Filter>('open');
  const tasks = useTasks();
  const timeZone = useWorkspaceTimezone();

  const all = tasks.data ?? [];
  const count = (value: Filter) =>
    value === 'all' ? all.length : all.filter((t) => t.status === value).length;
  const visible = filter === 'all' ? all : all.filter((t) => t.status === filter);

  return (
    <PageStack>
      <PageHeader
        kicker="Workspace data"
        title="Tasks"
        description="Follow-ups for the team. The agent can list them, and create new ones once a person approves."
      />
      <DataNotice tools={['list_tasks', 'create_task']}>
        Tasks the agent creates are marked <strong>Agent</strong> and always went through an
        approval first.
      </DataNotice>

      <SectionCard
        title="Task list"
        flush
        action={
          <Tabs
            value={filter}
            onChange={(_event, value: Filter) => setFilter(value)}
            aria-label="Filter tasks"
            sx={{ minHeight: 0, '& .MuiTab-root': { minHeight: 36, py: 0.5, px: 1.5 } }}
          >
            {FILTERS.map(({ value, label }) => (
              <Tab
                key={value}
                value={value}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    {label}
                    {tasks.data && (
                      <Typography variant="mono" color="text.secondary" sx={{ fontSize: 11.5 }}>
                        {count(value)}
                      </Typography>
                    )}
                  </Box>
                }
              />
            ))}
          </Tabs>
        }
      >
        {tasks.isPending ? (
          <Box sx={{ p: 2.5, display: 'grid', gap: 1.5 }}>
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={52} />
            ))}
          </Box>
        ) : tasks.isError ? (
          <Box sx={{ p: 2.5 }}>
            <Alert severity="error">{getErrorMessage(tasks.error)}</Alert>
          </Box>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<ChecklistOutlined />}
            title={filter === 'done' ? 'Nothing done yet' : 'No tasks here'}
            description="Tasks appear here when the team or an approved agent run creates them."
          />
        ) : (
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {visible.map((task) => (
              <TaskRow key={task.id} task={task} timeZone={timeZone} />
            ))}
          </Box>
        )}
      </SectionCard>
    </PageStack>
  );
}
