import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import ChecklistOutlined from '@mui/icons-material/ChecklistOutlined';
import ContactsOutlined from '@mui/icons-material/ContactsOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import OutboxOutlined from '@mui/icons-material/OutboxOutlined';
import SmartToyOutlined from '@mui/icons-material/SmartToyOutlined';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';
import Tune from '@mui/icons-material/Tune';
import { Links } from '@/config/paths';

export interface NavItem {
  href: string;
  label: string;
  Icon: typeof Tune;
  badge?: 'approvals';
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    label: 'Agent',
    items: [
      { href: Links.index, label: 'Overview', Icon: SpaceDashboardOutlined },
      { href: Links.agent.index, label: 'Agent console', Icon: SmartToyOutlined },
      { href: Links.runs.index, label: 'Run log', Icon: HistoryOutlined },
      {
        href: Links.approvals.index,
        label: 'Approvals',
        Icon: FactCheckOutlined,
        badge: 'approvals',
      },
      { href: Links.tools.index, label: 'Tools & access', Icon: Tune },
    ],
  },
  {
    label: 'Workspace data',
    items: [
      { href: Links.crm.contacts, label: 'Contacts', Icon: ContactsOutlined },
      { href: Links.crm.tasks, label: 'Tasks', Icon: ChecklistOutlined },
      { href: Links.crm.calendar, label: 'Calendar', Icon: CalendarMonthOutlined },
      { href: Links.crm.outbox, label: 'Outbox', Icon: OutboxOutlined },
    ],
  },
];
