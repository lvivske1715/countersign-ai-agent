'use client';

import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageStack } from '@/components/ui/PageStack';
import { SectionCard } from '@/components/ui/SectionCard';
import { SourceChip } from '@/components/ui/SourceChip';
import { type Booking, type Opening, useBookings, useOpenings } from '@/api';
import { dayKey, formatInZone } from '@/lib/dates';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { DataNotice } from './DataNotice';

function groupByDay<T>(items: T[], date: (item: T) => string, timeZone: string) {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const key = dayKey(date(item), timeZone);

    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return [...groups.entries()];
}

function byResource(openings: Opening[]) {
  const groups = new Map<string, Opening[]>();

  for (const opening of openings) {
    groups.set(opening.resourceName, [...(groups.get(opening.resourceName) ?? []), opening]);
  }

  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

const dayHeading = (key: string) =>
  formatInZone(`${key}T12:00:00Z`, 'UTC', { weekday: 'long', day: 'numeric', month: 'long' });

const time = (value: string, timeZone: string) =>
  formatInZone(value, timeZone, { hour: '2-digit', minute: '2-digit', hour12: false });

function BookingRow({ booking, timeZone }: { booking: Booking; timeZone: string }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: '112px 1fr auto' },
        gap: { xs: 0.75, sm: 2 },
        alignItems: 'center',
        px: 2.5,
        py: 1.75,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="mono" sx={{ fontSize: 13, fontWeight: 600 }}>
        {time(booking.startsAt, timeZone)}–{time(booking.endsAt, timeZone)}
      </Typography>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <PersonOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {booking.contact.name}
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }} noWrap>
          {booking.resource.name}
          {booking.note && ` · ${booking.note}`}
        </Typography>
      </Box>
      <Box>
        <SourceChip source={booking.source} />
      </Box>
    </Box>
  );
}

function UpcomingBookings() {
  const bookings = useBookings();

  return (
    <SectionCard
      kicker="Next 30 days"
      title="Upcoming bookings"
      flush
      action={
        bookings.data && (
          <Typography variant="mono" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
            {bookings.data.bookings.length} booked
          </Typography>
        )
      }
    >
      {bookings.isPending ? (
        <Box sx={{ p: 2.5, display: 'grid', gap: 1.5 }}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={52} />
          ))}
        </Box>
      ) : bookings.isError ? (
        <Box sx={{ p: 2.5 }}>
          <Alert severity="error">{getErrorMessage(bookings.error)}</Alert>
        </Box>
      ) : bookings.data.bookings.length === 0 ? (
        <EmptyState
          icon={<EventBusyOutlined />}
          title="Nothing booked yet"
          description="Bookings the team or an approved agent run makes will show up here."
        />
      ) : (
        groupByDay(bookings.data.bookings, (b) => b.startsAt, bookings.data.timezone).map(
          ([day, items]) => (
            <Box key={day} component="section" aria-label={dayHeading(day)}>
              <Box
                sx={{
                  px: 2.5,
                  py: 1,
                  bgcolor: 'background.sunken',
                  borderTop: 1,
                  borderColor: 'divider',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <Typography variant="kicker" color="text.secondary">
                  {dayHeading(day)}
                </Typography>
                <Typography variant="mono" color="text.disabled" sx={{ fontSize: 11 }}>
                  {items.length}
                </Typography>
              </Box>
              {items.map((booking) => (
                <BookingRow key={booking.id} booking={booking} timeZone={bookings.data.timezone} />
              ))}
            </Box>
          ),
        )
      )}
    </SectionCard>
  );
}

function OpenSlots() {
  const [resourceId, setResourceId] = useState('');
  const bookings = useBookings();
  const openings = useOpenings({ resourceId: resourceId || undefined, days: 3 });
  const timeZone = openings.data?.timezone ?? bookings.data?.timezone ?? 'UTC';
  const resources = bookings.data?.resources ?? [];

  return (
    <SectionCard
      kicker="What the agent sees"
      title="Open slots"
      description="The same openings find_open_slots returns, for the next three days."
      fill={false}
    >
      <TextField
        select
        size="small"
        label="Calendar"
        value={resourceId}
        onChange={(event) => setResourceId(event.target.value)}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        <MenuItem value="">All calendars</MenuItem>
        {resources.map((resource) => (
          <MenuItem key={resource.id} value={resource.id}>
            {resource.name}
          </MenuItem>
        ))}
      </TextField>

      <Box
        sx={{ mt: 2.5, display: 'grid', gap: 2.5, opacity: openings.isPlaceholderData ? 0.6 : 1 }}
      >
        {openings.isPending ? (
          <Skeleton variant="rounded" height={140} />
        ) : openings.isError ? (
          <Alert severity="error">{getErrorMessage(openings.error)}</Alert>
        ) : openings.data.openings.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No openings in the next three days.
          </Typography>
        ) : (
          groupByDay<Opening>(openings.data.openings, (o) => o.startsAt, timeZone).map(
            ([day, items]) => (
              <Box key={day}>
                <Typography variant="kicker" color="text.secondary" component="h3">
                  {dayHeading(day)}
                </Typography>
                <Box sx={{ mt: 1, display: 'grid', gap: 1.25 }}>
                  {byResource(items).map(([resourceName, slots]) => (
                    <Box key={resourceName}>
                      {!resourceId && (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ fontSize: 12.5, mb: 0.5 }}
                        >
                          {resourceName}
                        </Typography>
                      )}
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                        {slots.map((opening) => (
                          <Chip
                            key={opening.startsAt}
                            size="small"
                            variant="outlined"
                            label={time(opening.startsAt, timeZone)}
                            title={`${opening.label} · ${opening.resourceName}`}
                            sx={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: 12 }}
                          />
                        ))}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            ),
          )
        )}
      </Box>
    </SectionCard>
  );
}

function Calendars() {
  const bookings = useBookings();

  return (
    <SectionCard kicker="Bookable" title="Calendars" flush fill={false}>
      {bookings.data?.resources.map((resource, index) => (
        <Box
          key={resource.id}
          sx={{ px: 2.5, py: 1.75, borderTop: index ? 1 : 0, borderColor: 'divider' }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {resource.name}
            </Typography>
            <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
              {resource.slotMinutes} min
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>
            {resource.description}
          </Typography>
        </Box>
      )) ?? (
        <Box sx={{ p: 2.5 }}>
          <Skeleton variant="rounded" height={80} />
        </Box>
      )}
    </SectionCard>
  );
}

export function CalendarPage() {
  const bookings = useBookings();

  return (
    <PageStack>
      <PageHeader
        kicker="Workspace data"
        title="Calendar"
        description={
          <>
            Openings come from each calendar’s weekly hours, so they never run out. Times are in{' '}
            <Box component="strong" sx={{ color: 'text.primary' }}>
              {bookings.data?.timezone ?? 'the workspace timezone'}
            </Box>
            .
          </>
        }
      />
      <DataNotice tools={['find_open_slots', 'book_slot']}>
        The agent can only book a real opening, and only after approval. If two runs try to take the
        same slot, the database lets exactly one of them have it.
      </DataNotice>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <UpcomingBookings />
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }} sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}>
          <OpenSlots />
          <Calendars />
        </Grid>
      </Grid>
    </PageStack>
  );
}
