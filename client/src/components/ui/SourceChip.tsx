import PersonOutline from '@mui/icons-material/PersonOutlined';
import SmartToyOutlined from '@mui/icons-material/SmartToyOutlined';
import Chip from '@mui/material/Chip';
import type { RecordSource } from '@/api';

/** Marks whether a record came from a person or from an approved agent tool call. */
export function SourceChip({ source }: { source: RecordSource }) {
  const agent = source === 'agent';

  return (
    <Chip
      size="small"
      variant="outlined"
      color={agent ? 'primary' : 'default'}
      icon={agent ? <SmartToyOutlined /> : <PersonOutline />}
      label={agent ? 'Agent' : 'Team'}
      sx={{ '& .MuiChip-icon': { fontSize: 15 } }}
    />
  );
}
