'use client';

import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import Logout from '@mui/icons-material/Logout';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { RoleChip } from '@/components/ui/RoleChip';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { type Session, useLogout } from '@/api';
import { Links } from '@/config/paths';

export function UserMenu({ session }: { session: Session }) {
  const { user, workspace } = session;
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const logout = useLogout();
  const router = useRouter();
  const open = Boolean(anchor);

  return (
    <>
      <ButtonBase
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        sx={{
          gap: 1.25,
          py: 0.5,
          pl: 0.5,
          pr: 1,
          borderRadius: 99,
          border: 1,
          borderColor: open ? 'divider' : 'transparent',
          '&:hover': { borderColor: 'divider' },
        }}
      >
        <UserAvatar name={user.name} size={32} />
        <Typography variant="body2" sx={{ fontWeight: 600, display: { xs: 'none', md: 'block' } }}>
          {user.name}
        </Typography>
        <KeyboardArrowDown
          fontSize="small"
          sx={{
            color: 'text.secondary',
            transition: 'transform .2s',
            transform: open ? 'rotate(180deg)' : 'none',
          }}
        />
      </ButtonBase>

      <Menu
        anchorEl={anchor}
        open={open}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 280 } } }}
      >
        <Box sx={{ px: 2, pt: 1, pb: 1.5 }}>
          <Typography variant="subtitle2">{user.name}</Typography>
          <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
            {user.email}
          </Typography>
          <Box sx={{ mt: 1.25, display: 'flex', alignItems: 'center', gap: 1 }}>
            <RoleChip role={user.role} />
            <Typography variant="caption" color="text.secondary" noWrap>
              {workspace.name}
            </Typography>
          </Box>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setConfirmLogout(true);
          }}
          sx={{ mt: 0.5, mx: 0.75, borderRadius: 2 }}
        >
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out?"
        description={`You’ll need to sign in again to review ${workspace.name}’s agent runs.`}
        confirmLabel="Sign out"
        loading={logout.isPending}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() =>
          logout.mutate(undefined, {
            onSuccess: () => router.replace(Links.login),
            onSettled: () => setConfirmLogout(false),
          })
        }
      />
    </>
  );
}
