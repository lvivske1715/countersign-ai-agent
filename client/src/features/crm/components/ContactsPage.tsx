'use client';

import PersonSearchOutlined from '@mui/icons-material/PersonSearchOutlined';
import Search from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { SectionCard } from '@/components/ui/SectionCard';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useContacts } from '@/api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { DataNotice } from './DataNotice';

export function ContactsPage() {
  const [search, setSearch] = useState('');
  const query = useDebouncedValue(search.trim());
  const contacts = useContacts(query);

  return (
    <PageStack>
      <PageHeader
        kicker="Workspace data"
        title="Contacts"
        description="The people in this workspace’s CRM. The agent finds them by name, email, company or phone before it books, emails or creates a task."
      />
      <DataNotice tools={['search_contacts']}>
        The agent can only look contacts up. It can’t create, change or delete them.
      </DataNotice>

      <SectionCard
        title="All contacts"
        action={
          <TextField
            size="small"
            placeholder="Search contacts"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: { xs: 180, sm: 260 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" />
                  </InputAdornment>
                ),
              },
              htmlInput: { 'aria-label': 'Search contacts' },
            }}
          />
        }
        flush
      >
        <Box sx={{ height: 2 }}>{contacts.isFetching && <LinearProgress sx={{ height: 2 }} />}</Box>
        {contacts.isPending ? (
          <Box sx={{ p: 2.5, display: 'grid', gap: 1.5 }}>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={44} />
            ))}
          </Box>
        ) : contacts.isError ? (
          <Box sx={{ p: 2.5 }}>
            <Alert severity="error">{getErrorMessage(contacts.error)}</Alert>
          </Box>
        ) : contacts.data.length === 0 ? (
          <EmptyState
            icon={<PersonSearchOutlined />}
            title="No contacts match"
            description={`Nothing found for “${query}”. Try part of a name, email or phone number.`}
          />
        ) : (
          <TableContainer>
            <Table aria-label="Contacts">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ pl: 2.5 }}>Name</TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Phone</TableCell>
                  <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }}>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {contacts.data.map((contact) => (
                  <TableRow key={contact.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                    <TableCell sx={{ pl: 2.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <UserAvatar name={contact.name} size={34} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {contact.name}
                            {contact.company && (
                              <Typography component="span" variant="body2" color="text.secondary">
                                {' · '}
                                {contact.company}
                              </Typography>
                            )}
                          </Typography>
                          <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
                            {contact.email}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell
                      sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }}
                    >
                      <Typography variant="mono" sx={{ fontSize: 12.5 }}>
                        {contact.phone || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell
                      sx={{ display: { xs: 'none', lg: 'table-cell' }, color: 'text.secondary' }}
                    >
                      {contact.notes}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </SectionCard>
    </PageStack>
  );
}
