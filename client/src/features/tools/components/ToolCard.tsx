'use client';

import CheckCircle from '@mui/icons-material/CheckCircle';
import LockOutlined from '@mui/icons-material/LockOutlined';
import PauseCircleOutlined from '@mui/icons-material/PauseCircleOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import PowerSettingsNew from '@mui/icons-material/PowerSettingsNew';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { RoleChip } from '@/components/ui/RoleChip';
import type { Tool } from '@/api';
import { KIND_META, TOOL_ICONS } from '../utils/toolMeta';

interface ToolCardProps {
  tool: Tool;
  canTest: boolean;
  canManage: boolean;
  onTest: () => void;
  onManage: () => void;
}

export function ToolCard({ tool, canTest, canManage, onTest, onManage }: ToolCardProps) {
  const Icon = TOOL_ICONS[tool.name] ?? PlayArrowRounded;
  const kind = KIND_META[tool.kind];
  const { policy, access } = tool;

  return (
    <Card
      component="article"
      aria-label={tool.title}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'border-color .2s, box-shadow .2s',
        '&:hover': { borderColor: `${kind.color}.main` },
        ...(!policy.enabled && { bgcolor: 'background.sunken' }),
      }}
    >
      <Box sx={{ p: 2.5, display: 'flex', gap: 1.75, alignItems: 'flex-start' }}>
        <Box
          sx={{
            width: 42,
            height: 42,
            flexShrink: 0,
            borderRadius: 2.5,
            display: 'grid',
            placeItems: 'center',
            color: policy.enabled ? `${kind.color}.main` : 'text.disabled',
            bgcolor: 'background.sunken',
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Icon fontSize="small" />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography
              variant="subtitle1"
              component="h3"
              sx={{ fontWeight: 650, color: policy.enabled ? 'text.primary' : 'text.secondary' }}
            >
              {tool.title}
            </Typography>
            {!policy.enabled && (
              <Chip
                size="small"
                icon={<PowerSettingsNew />}
                label="Switched off"
                sx={{ '& .MuiChip-icon': { fontSize: 14 } }}
              />
            )}
          </Box>
          <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
            {tool.name}
          </Typography>
        </Box>
        <Chip
          size="small"
          variant="outlined"
          color={kind.color}
          icon={tool.kind === 'write' ? <PauseCircleOutlined /> : <VisibilityOutlined />}
          label={kind.label}
          sx={{ flexShrink: 0, '& .MuiChip-icon': { fontSize: 15 } }}
        />
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ px: 2.5, flex: 1 }}>
        {tool.description}
      </Typography>

      <Box
        sx={{
          mt: 2.5,
          px: 2.5,
          py: 1.75,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
          <Typography variant="kicker" color="text.secondary" sx={{ mr: 0.25 }}>
            Granted to
          </Typography>
          {policy.allowedRoles.length ? (
            policy.allowedRoles.map((role) => <RoleChip key={role} role={role} />)
          ) : (
            <Chip size="small" label="Nobody" variant="outlined" />
          )}
          {policy.customized && (
            <Tooltip title="An admin changed this from the tool’s defaults">
              <Typography variant="mono" color="primary.main" sx={{ fontSize: 11, ml: 0.25 }}>
                custom
              </Typography>
            </Tooltip>
          )}
        </Box>

        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.75 }}>
          {access.allowed ? (
            <>
              <CheckCircle sx={{ fontSize: 16, color: 'success.main' }} />
              <Typography variant="body2" sx={{ fontSize: 13, fontWeight: 500 }}>
                You can use this
              </Typography>
            </>
          ) : (
            <Tooltip title={access.message}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, cursor: 'help' }}>
                <LockOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>
                  {access.message}
                </Typography>
              </Box>
            </Tooltip>
          )}
        </Box>
      </Box>

      {(canTest || canManage) && (
        <Box
          sx={{
            px: 2,
            py: 1.25,
            display: 'flex',
            gap: 1,
            borderTop: 1,
            borderColor: 'divider',
            bgcolor: 'background.sunken',
          }}
        >
          {canTest && (
            <Button size="small" startIcon={<PlayArrowRounded />} onClick={onTest}>
              Try it
            </Button>
          )}
          {canManage && (
            <Button size="small" color="inherit" startIcon={<TuneOutlined />} onClick={onManage}>
              Edit access
            </Button>
          )}
        </Box>
      )}
    </Card>
  );
}
