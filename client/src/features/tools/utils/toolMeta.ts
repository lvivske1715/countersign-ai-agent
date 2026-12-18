import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import ChecklistOutlined from '@mui/icons-material/ChecklistOutlined';
import EventAvailableOutlined from '@mui/icons-material/EventAvailableOutlined';
import ForwardToInboxOutlined from '@mui/icons-material/ForwardToInboxOutlined';
import PersonSearchOutlined from '@mui/icons-material/PersonSearchOutlined';
import PlaylistAddOutlined from '@mui/icons-material/PlaylistAddOutlined';
import type { ToolAccessDenial, ToolKind } from '@/api';

export const TOOL_ICONS: Record<string, typeof ChecklistOutlined> = {
  search_contacts: PersonSearchOutlined,
  list_tasks: ChecklistOutlined,
  find_open_slots: CalendarMonthOutlined,
  create_task: PlaylistAddOutlined,
  book_slot: EventAvailableOutlined,
  send_email: ForwardToInboxOutlined,
};

export const KIND_META: Record<
  ToolKind,
  { label: string; heading: string; caption: string; color: 'success' | 'warning' }
> = {
  read: {
    label: 'Read-only',
    heading: 'Tools that read data',
    caption: 'Run straight away, still checked against the caller’s role on every call.',
    color: 'success',
  },
  write: {
    label: 'Needs approval',
    heading: 'Tools that change data',
    caption:
      'Always pause the run until a person approves the exact call. This is not a setting: no policy can turn it off.',
    color: 'warning',
  },
};

export const DENIAL_SHORT: Record<ToolAccessDenial, string> = {
  ACCOUNT_INACTIVE: 'Account inactive',
  NO_RUN_PERMISSION: 'Your role can’t run tools',
  TOOL_DISABLED: 'Switched off',
  ROLE_NOT_ALLOWED: 'Not granted to your role',
};
