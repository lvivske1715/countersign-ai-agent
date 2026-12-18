'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { RoleChip } from '@/components/ui/RoleChip';
import { SectionCard } from '@/components/ui/SectionCard';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useMembers } from '@/api';
import { getErrorMessage } from '@/lib/getErrorMessage';

export function MembersCard({ currentUserId }: { currentUserId: string }) {
  const members = useMembers();

  return (
    <SectionCard
      kicker="Workspace"
      title="Who can run and approve"
      action={
        members.data && (
          <Typography variant="mono" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
            {members.data.length} {members.data.length === 1 ? 'member' : 'members'}
          </Typography>
        )
      }
      flush
      fill={false}
    >
      {members.isPending ? (
        <Box sx={{ p: 2.5, display: 'grid', gap: 2 }}>
          {[0, 1, 2].map((i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
              <Skeleton variant="circular" width={36} height={36} />
              <Skeleton variant="text" width="60%" />
            </Box>
          ))}
        </Box>
      ) : members.isError ? (
        <Box sx={{ p: 2.5 }}>
          <Alert severity="error">{getErrorMessage(members.error)}</Alert>
        </Box>
      ) : (
        <List disablePadding>
          {members.data.map((member, index) => (
            <ListItem
              key={member.id}
              sx={{ px: 2.5, py: 1.5, gap: 1.5, borderTop: index ? 1 : 0, borderColor: 'divider' }}
            >
              <UserAvatar name={member.name} />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {member.name}
                  {member.id === currentUserId && (
                    <Typography
                      component="span"
                      variant="kicker"
                      color="text.secondary"
                      sx={{ ml: 1 }}
                    >
                      you
                    </Typography>
                  )}
                </Typography>
                <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }} noWrap>
                  {member.email}
                </Typography>
              </Box>
              <RoleChip role={member.role} />
            </ListItem>
          ))}
        </List>
      )}
    </SectionCard>
  );
}
