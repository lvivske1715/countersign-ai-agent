'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wordmark } from '@/components/ui/Logo';
import { RoleChip } from '@/components/ui/RoleChip';
import { type Session, useApprovals } from '@/api';
import { Links } from '@/config/paths';
import { NAV } from './navigation';

interface SidebarProps {
  session: Session;
  onNavigate?: () => void;
}

export function Sidebar({ session, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { workspace, user } = session;
  const approvals = useApprovals('pending');
  const counts: Record<'approvals', number> = { approvals: approvals.data?.counts.pending ?? 0 };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', p: 2, overflowY: 'auto' }}>
      <Box
        component={Link}
        href={Links.index}
        aria-label="Countersign home"
        onClick={onNavigate}
        sx={{ px: 1, py: 1, display: 'inline-flex', textDecoration: 'none' }}
      >
        <Wordmark />
      </Box>

      <Box
        sx={{
          mt: 2.5,
          p: 1.5,
          borderRadius: 2.5,
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.sunken',
        }}
      >
        <Typography variant="kicker" color="text.secondary">
          Workspace
        </Typography>
        <Typography variant="subtitle2" sx={{ mt: 0.25, lineHeight: 1.3 }} noWrap>
          {workspace.name}
        </Typography>
        <Typography variant="mono" color="text.secondary" sx={{ fontSize: 11.5 }}>
          {workspace.timezone}
        </Typography>
      </Box>

      <Box component="nav" aria-label="Main" sx={{ mt: 2.5, display: 'grid', gap: 2.5 }}>
        {NAV.map((section) => (
          <Box key={section.label}>
            <Typography
              variant="kicker"
              color="text.disabled"
              component="h2"
              sx={{ px: 1.5, mb: 0.75, display: 'block' }}
            >
              {section.label}
            </Typography>
            <List disablePadding sx={{ display: 'grid', gap: 0.25 }}>
              {section.items.map(({ href, label, Icon, badge }) => {
                const active = href === Links.index ? pathname === href : pathname.startsWith(href);

                return (
                  <ListItemButton
                    key={href}
                    component={Link}
                    href={href}
                    onClick={onNavigate}
                    selected={active}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      py: 0.9,
                      '&.Mui-selected': {
                        bgcolor: 'primary.main',
                        color: 'primary.contrastText',
                        '& .MuiListItemIcon-root': { color: 'inherit' },
                        '&:hover': { bgcolor: 'primary.dark' },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 34, color: 'text.secondary' }}>
                      <Icon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={label}
                      slotProps={{
                        primary: { sx: { fontSize: 14, fontWeight: active ? 600 : 500 } },
                      }}
                    />
                    {badge && counts[badge] > 0 && (
                      <Chip
                        label={counts[badge]}
                        size="small"
                        color={active ? 'default' : 'warning'}
                        aria-label={`${counts[badge]} waiting`}
                        sx={{ height: 20, minWidth: 24, fontSize: 11.5, fontWeight: 700 }}
                      />
                    )}
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        ))}
      </Box>

      <Box sx={{ mt: 'auto', p: 1.5, borderRadius: 2.5, border: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="kicker" color="text.secondary">
            Your access
          </Typography>
          <RoleChip role={user.role} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: 12.5 }}>
          {session.permissions.length} permissions, checked by the server on every request.
        </Typography>
      </Box>
    </Box>
  );
}
