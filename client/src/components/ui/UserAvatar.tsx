import Avatar, { type AvatarProps } from '@mui/material/Avatar';
import { initialsOf } from '@/lib/initials';

const HUES = [252, 200, 160, 28, 330, 280];

function hueOf(name: string) {
  let hash = 0;

  for (const char of name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return HUES[hash % HUES.length]!;
}

interface UserAvatarProps extends Omit<AvatarProps, 'children'> {
  name: string;
  size?: number;
}

export function UserAvatar({ name, size = 36, sx, ...props }: UserAvatarProps) {
  const hue = hueOf(name);

  return (
    <Avatar
      aria-hidden="true"
      sx={[
        {
          width: size,
          height: size,
          fontSize: size * 0.38,
          fontWeight: 650,
          letterSpacing: '-0.02em',
          color: `hsl(${hue} 55% 32%)`,
          bgcolor: `hsl(${hue} 70% 92%)`,
        },
        (theme) =>
          theme.applyStyles('dark', {
            color: `hsl(${hue} 80% 82%)`,
            bgcolor: `hsl(${hue} 30% 22%)`,
          }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    >
      {initialsOf(name)}
    </Avatar>
  );
}
