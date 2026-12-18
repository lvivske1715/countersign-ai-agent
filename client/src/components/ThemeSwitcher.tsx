'use client';

import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import SettingsBrightness from '@mui/icons-material/SettingsBrightness';
import IconButton from '@mui/material/IconButton';
import { useColorScheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';

const ORDER = ['system', 'light', 'dark'] as const;

type Mode = (typeof ORDER)[number];

const META: Record<Mode, { label: string; Icon: typeof LightModeOutlined }> = {
  system: { label: 'System', Icon: SettingsBrightness },
  light: { label: 'Light', Icon: LightModeOutlined },
  dark: { label: 'Dark', Icon: DarkModeOutlined },
};

export function ThemeToggle() {
  const { mode, setMode } = useColorScheme();

  // `mode` is undefined until the stored preference is read on the client.
  const current: Mode = mode ?? 'system';
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]!;
  const { label, Icon } = META[current];

  return (
    <Tooltip title={`Theme: ${label}. Switch to ${META[next].label}`}>
      <IconButton
        onClick={() => setMode(next)}
        aria-label={`Theme: ${label}. Switch to ${META[next].label}`}
        sx={{ border: 1, borderColor: 'divider', color: 'text.secondary' }}
        size="small"
      >
        <Icon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}
