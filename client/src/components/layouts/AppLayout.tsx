'use client';

import MenuIcon from '@mui/icons-material/Menu';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import { type ReactNode, useState } from 'react';
import { ThemeToggle } from '@/components/ThemeSwitcher';
import { Logo } from '@/components/ui/Logo';
import { useSession } from '@/api';
import { Sidebar } from './Sidebar';
import { UserMenu } from './UserMenu';

const SIDEBAR_WIDTH = 264;

export function AppLayout({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!session) {
    return null;
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', lg: 'block' },
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          borderRight: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Box sx={{ position: 'sticky', top: 0, height: '100dvh' }}>
          <Sidebar session={session} />
        </Box>
      </Box>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { lg: 'none' } }}
        slotProps={{ paper: { sx: { width: SIDEBAR_WIDTH } } }}
      >
        <Sidebar session={session} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Box
          component="header"
          sx={(theme) => ({
            position: 'sticky',
            top: 0,
            zIndex: theme.zIndex.appBar,
            height: 64,
            px: { xs: 2, sm: 4 },
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            backdropFilter: 'blur(12px)',
            backgroundColor: theme.alpha((theme.vars || theme).palette.background.default, 0.8),
          })}
        >
          <IconButton
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            sx={{ display: { lg: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ display: { lg: 'none' } }}>
            <Logo size={28} />
          </Box>
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ThemeToggle />
            <UserMenu session={session} />
          </Box>
        </Box>

        <Box
          component="main"
          sx={{
            flex: 1,
            width: '100%',
            maxWidth: 1240,
            mx: 'auto',
            px: { xs: 2, sm: 4 },
            py: { xs: 3, sm: 5 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
