import SmartToyOutlined from '@mui/icons-material/SmartToyOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

/** Explains how a data page relates to the agent's tools. */
export function DataNotice({ tools, children }: { tools: string[]; children: ReactNode }) {
  return (
    <Box
      sx={(theme) => ({
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-start',
        p: 2,
        borderRadius: 3,
        border: 1,
        borderColor: theme.alpha((theme.vars || theme).palette.primary.main, 0.25),
        bgcolor: theme.alpha((theme.vars || theme).palette.primary.main, 0.05),
      })}
    >
      <SmartToyOutlined sx={{ color: 'primary.main', fontSize: 20, mt: 0.25 }} />
      <Box>
        <Typography variant="body2">{children}</Typography>
        <Box sx={{ mt: 0.75, display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {tools.map((tool) => (
            <Typography
              key={tool}
              variant="mono"
              sx={{
                fontSize: 11.5,
                px: 0.75,
                py: 0.25,
                borderRadius: 1,
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
              }}
            >
              {tool}
            </Typography>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
