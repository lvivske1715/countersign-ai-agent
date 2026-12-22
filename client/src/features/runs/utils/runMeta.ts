import BlockOutlined from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineOutlined from '@mui/icons-material/ErrorOutlineOutlined';
import HourglassTopOutlined from '@mui/icons-material/HourglassTopOutlined';
import MoneyOffOutlined from '@mui/icons-material/MoneyOffOutlined';
import SyncOutlined from '@mui/icons-material/SyncOutlined';
import type { RunStatus, StepStatus } from '@/api';

type Tone = 'primary' | 'warning' | 'success' | 'error' | 'default';

export const RUN_STATUS_META: Record<
  RunStatus,
  { label: string; tone: Tone; Icon: typeof SyncOutlined; description: string }
> = {
  running: {
    label: 'Running',
    tone: 'primary',
    Icon: SyncOutlined,
    description: 'The agent is working. New steps appear as they happen.',
  },
  awaiting_approval: {
    label: 'Awaiting approval',
    tone: 'warning',
    Icon: HourglassTopOutlined,
    description: 'Paused on an action that changes data, until a person decides on it.',
  },
  completed: {
    label: 'Completed',
    tone: 'success',
    Icon: CheckCircleOutlined,
    description: 'The agent finished and wrote a summary.',
  },
  failed: {
    label: 'Failed',
    tone: 'error',
    Icon: ErrorOutlineOutlined,
    description: 'The run stopped on an error.',
  },
  cancelled: {
    label: 'Cancelled',
    tone: 'default',
    Icon: BlockOutlined,
    description: 'A person stopped the run.',
  },
  budget_exceeded: {
    label: 'Spend limit hit',
    tone: 'error',
    Icon: MoneyOffOutlined,
    description: 'The run stopped before a model call that could cost more than was left.',
  },
};

export const RUN_STATUS_ORDER: RunStatus[] = [
  'running',
  'awaiting_approval',
  'completed',
  'failed',
  'budget_exceeded',
  'cancelled',
];

export const STEP_STATUS_META: Record<StepStatus, { label: string; tone: Tone }> = {
  ok: { label: 'Done', tone: 'success' },
  error: { label: 'Error', tone: 'error' },
  denied: { label: 'Denied by server', tone: 'error' },
  pending: { label: 'Waiting for approval', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'error' },
  skipped: { label: 'Skipped', tone: 'default' },
};

export const isActive = (status: RunStatus) =>
  status === 'running' || status === 'awaiting_approval';
