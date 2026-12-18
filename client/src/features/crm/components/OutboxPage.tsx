'use client';

import MarkEmailReadOutlined from '@mui/icons-material/MarkEmailReadOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import ListItemButton from '@mui/material/ListItemButton';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { SourceChip } from '@/components/ui/SourceChip';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { type Email, useEmails } from '@/api';
import { useWorkspaceTimezone } from '@/hooks/useWorkspaceTimezone';
import { formatInZone, timeAgo } from '@/lib/dates';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { DataNotice } from './DataNotice';

function Reader({ email, timeZone }: { email: Email; timeZone: string }) {
  return (
    <Box component="article" aria-label={email.subject} sx={{ p: { xs: 2.5, md: 3.5 } }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5" component="h2" sx={{ fontSize: { xs: 20, md: 24 } }}>
          {email.subject}
        </Typography>
        <SourceChip source={email.source} />
      </Box>
      <Box sx={{ mt: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <UserAvatar name={email.toName} size={38} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2">
            <Box component="span" sx={{ color: 'text.secondary' }}>
              To{' '}
            </Box>
            <strong>{email.toName}</strong>
          </Typography>
          <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
            {email.toEmail}
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto', fontSize: 13 }}>
          {formatInZone(email.sentAt, timeZone, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Typography>
      </Box>
      <Divider sx={{ my: 3 }} />
      <Typography sx={{ whiteSpace: 'pre-wrap', maxWidth: 640 }}>{email.body}</Typography>
    </Box>
  );
}

export function OutboxPage() {
  const emails = useEmails();
  const timeZone = useWorkspaceTimezone();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = emails.data ?? [];
  const selected = list.find((e) => e.id === selectedId) ?? list[0];

  return (
    <PageStack>
      <PageHeader
        kicker="Workspace data"
        title="Outbox"
        description="Every email sent from this workspace. Delivery is simulated: messages are stored here and never leave the app."
      />
      <DataNotice tools={['send_email']}>
        Emails reach customers, so by default only admins can let the agent send them, and each one
        is approved word for word before it goes.
      </DataNotice>

      {emails.isPending ? (
        <Skeleton variant="rounded" height={360} />
      ) : emails.isError ? (
        <Alert severity="error">{getErrorMessage(emails.error)}</Alert>
      ) : list.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MarkEmailReadOutlined />}
            title="No emails yet"
            description="Emails the agent sends after approval will appear here."
          />
        </Card>
      ) : (
        <Card sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '340px 1fr' } }}>
          <Box
            component="nav"
            aria-label="Sent emails"
            sx={{
              borderStyle: 'solid',
              borderColor: 'divider',
              borderWidth: 0,
              borderRightWidth: { md: 1 },
              borderBottomWidth: { xs: 1, md: 0 },
            }}
          >
            {list.map((email, index) => (
              <ListItemButton
                key={email.id}
                selected={email.id === selected?.id}
                onClick={() => setSelectedId(email.id)}
                sx={{
                  display: 'block',
                  borderRadius: 0,
                  px: 2.5,
                  py: 1.75,
                  borderTop: index ? 1 : 0,
                  borderColor: 'divider',
                  '&.Mui-selected': {
                    boxShadow: (theme) =>
                      `inset 3px 0 0 ${(theme.vars || theme).palette.primary.main}`,
                  },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {email.toName}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontSize: 12, whiteSpace: 'nowrap' }}
                  >
                    {timeAgo(email.sentAt)}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ fontSize: 13.5 }} noWrap>
                  {email.subject}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }} noWrap>
                  {email.body.replace(/\s+/g, ' ')}
                </Typography>
              </ListItemButton>
            ))}
          </Box>
          {selected && <Reader email={selected} timeZone={timeZone} />}
        </Card>
      )}
    </PageStack>
  );
}
