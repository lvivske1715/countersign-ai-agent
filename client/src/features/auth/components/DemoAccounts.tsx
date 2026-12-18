import ArrowForward from '@mui/icons-material/ArrowForward';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import Typography from '@mui/material/Typography';
import { RoleChip } from '@/components/ui/RoleChip';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { type DemoAccount, DEMO_WORKSPACES } from '@/config/demo';

interface DemoAccountsProps {
  pendingEmail: string | null;
  disabled: boolean;
  onPick: (account: DemoAccount) => void;
}

export function DemoAccounts({ pendingEmail, disabled, onPick }: DemoAccountsProps) {
  return (
    <Box sx={{ display: 'grid', gap: 2.5 }}>
      {DEMO_WORKSPACES.map((workspace) => (
        <Box key={workspace.name}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Typography variant="subtitle2">{workspace.name}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {workspace.description}
            </Typography>
          </Box>

          <List
            disablePadding
            sx={{ mt: 1, border: 1, borderColor: 'divider', borderRadius: 3, overflow: 'hidden' }}
          >
            {workspace.accounts.map((account, index) => {
              const pending = pendingEmail === account.email;

              return (
                <ListItemButton
                  key={account.email}
                  disabled={disabled}
                  onClick={() => onPick(account)}
                  sx={{
                    gap: 1.5,
                    borderRadius: 0,
                    py: 1,
                    borderTop: index ? 1 : 0,
                    borderColor: 'divider',
                    '&.Mui-disabled': { opacity: pending ? 1 : 0.5 },
                    '&:hover .demo-arrow': { transform: 'translateX(3px)', color: 'primary.main' },
                  }}
                >
                  <UserAvatar name={account.name} size={32} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {account.name}
                    </Typography>
                    <Typography
                      variant="mono"
                      color="text.secondary"
                      sx={{ fontSize: 11.5 }}
                      noWrap
                    >
                      {account.email}
                    </Typography>
                  </Box>
                  <RoleChip role={account.role} />
                  {pending ? (
                    <CircularProgress size={16} />
                  ) : (
                    <ArrowForward
                      className="demo-arrow"
                      sx={{ fontSize: 16, color: 'text.disabled', transition: 'all .2s' }}
                    />
                  )}
                </ListItemButton>
              );
            })}
          </List>
        </Box>
      ))}
    </Box>
  );
}
