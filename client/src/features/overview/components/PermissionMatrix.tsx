'use client';

import CheckCircle from '@mui/icons-material/CheckCircle';
import Remove from '@mui/icons-material/Remove';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { SectionCard } from '@/components/ui/SectionCard';
import { type UserRole, useRoleMatrix } from '@/api';
import { ROLE_META } from '@/config/roles';
import { getErrorMessage } from '@/lib/getErrorMessage';

export function PermissionMatrix({ currentRole }: { currentRole: UserRole }) {
  const matrix = useRoleMatrix();

  return (
    <SectionCard
      kicker="Access control"
      title="Roles and permissions"
      description="The server checks each permission on every request, so hiding a button is never the only guard."
      flush
    >
      {matrix.isPending ? (
        <Box sx={{ p: 2.5, display: 'grid', gap: 1.25 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={28} />
          ))}
        </Box>
      ) : matrix.isError ? (
        <Box sx={{ p: 2.5 }}>
          <Alert severity="error">{getErrorMessage(matrix.error)}</Alert>
        </Box>
      ) : (
        <TableContainer>
          <Table
            size="small"
            aria-label="Permissions by role"
            sx={{ '& th, & td': { px: { xs: 1, sm: 2 } }, '& th': { whiteSpace: 'nowrap' } }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ pl: { xs: 2, sm: 2.5 } }}>Permission</TableCell>
                {matrix.data.roles.map(({ role, description }) => (
                  <TableCell
                    key={role}
                    align="center"
                    sx={role === currentRole ? { color: 'primary.main' } : undefined}
                  >
                    <Tooltip title={description}>
                      <span>{ROLE_META[role].label}</span>
                    </Tooltip>
                    {role === currentRole && (
                      <Chip
                        label="You"
                        size="small"
                        color="primary"
                        sx={{ ml: 0.75, height: 16, fontSize: 9.5, letterSpacing: 0 }}
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {matrix.data.permissions.map(({ key, label }) => (
                <TableRow key={key} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  <TableCell sx={{ pl: { xs: 2, sm: 2.5 }, py: 1.25 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {label}
                    </Typography>
                    <Typography
                      variant="mono"
                      color="text.secondary"
                      sx={{ fontSize: 11.5, display: { xs: 'none', sm: 'inline' } }}
                    >
                      {key}
                    </Typography>
                  </TableCell>
                  {matrix.data.roles.map(({ role, permissions }) => {
                    const allowed = permissions.includes(key);

                    return (
                      <TableCell
                        key={role}
                        align="center"
                        sx={
                          role === currentRole
                            ? (theme) => ({
                                bgcolor: theme.alpha(
                                  (theme.vars || theme).palette.primary.main,
                                  0.06,
                                ),
                              })
                            : undefined
                        }
                      >
                        {allowed ? (
                          <CheckCircle
                            aria-label="Allowed"
                            sx={{ fontSize: 18, color: 'success.main' }}
                          />
                        ) : (
                          <Remove
                            aria-label="Not allowed"
                            sx={{ fontSize: 18, color: 'text.disabled' }}
                          />
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </SectionCard>
  );
}
