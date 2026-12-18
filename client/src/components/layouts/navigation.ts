import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import SmartToyOutlined from '@mui/icons-material/SmartToyOutlined';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';
import Tune from '@mui/icons-material/Tune';
import { Links } from '@/config/paths';

export interface NavItem {
  href: string;
  label: string;
  Icon: typeof Tune;
  soon?: boolean;
}

export const NAV: NavItem[] = [
  { href: Links.index, label: 'Overview', Icon: SpaceDashboardOutlined },
  { href: Links.agent.index, label: 'Agent console', Icon: SmartToyOutlined, soon: true },
  { href: Links.runs.index, label: 'Run log', Icon: HistoryOutlined, soon: true },
  { href: Links.approvals.index, label: 'Approvals', Icon: FactCheckOutlined, soon: true },
  { href: Links.tools.index, label: 'Tools & limits', Icon: Tune, soon: true },
];
