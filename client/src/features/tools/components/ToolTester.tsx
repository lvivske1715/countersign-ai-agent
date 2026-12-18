'use client';

import Close from '@mui/icons-material/Close';
import ExpandMore from '@mui/icons-material/ExpandMore';
import PauseCircleOutline from '@mui/icons-material/PauseCircleOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import Replay from '@mui/icons-material/Replay';
import TaskAlt from '@mui/icons-material/TaskAlt';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { type FormEvent, type ReactNode, useState } from 'react';
import { JsonBlock } from '@/components/ui/JsonBlock';
import { type Tool, useTestTool } from '@/api';
import { getErrorMessage } from '@/lib/getErrorMessage';
import { serverChecks } from '../utils/serverChecks';
import { KIND_META, TOOL_ICONS } from '../utils/toolMeta';
import { type FormValues, toFormValues, ToolInputForm, toToolInput } from './ToolInputForm';
import { ServerChecks } from './ServerChecks';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Typography variant="kicker" color="text.secondary" component="h3" sx={{ mb: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function TesterBody({ tool, onClose }: { tool: Tool; onClose: () => void }) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(tool.example));
  const test = useTestTool();
  const Icon = TOOL_ICONS[tool.name] ?? PlayArrowRounded;
  const kind = KIND_META[tool.kind];
  const result = test.data;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    test.mutate({ name: tool.name, input: toToolInput(tool.inputSchema, values) });
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <Box
        sx={{
          px: 3,
          py: 2.5,
          display: 'flex',
          gap: 1.75,
          alignItems: 'flex-start',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            flexShrink: 0,
            borderRadius: 2.5,
            display: 'grid',
            placeItems: 'center',
            color: `${kind.color}.main`,
            bgcolor: 'background.sunken',
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Icon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="kicker" color="text.secondary">
            Tool tester
          </Typography>
          <Typography variant="h6" component="h2" sx={{ lineHeight: 1.3 }}>
            {tool.title}
          </Typography>
          <Typography variant="mono" color="text.secondary" sx={{ fontSize: 12 }}>
            {tool.name}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close tester" edge="end">
          <Close />
        </IconButton>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 3, display: 'grid', gap: 3.5 }}>
        <Alert
          severity={tool.kind === 'write' ? 'warning' : 'info'}
          icon={tool.kind === 'write' ? <PauseCircleOutline /> : undefined}
          sx={{ alignItems: 'flex-start' }}
        >
          {tool.kind === 'write'
            ? 'This tool changes data, so the tester stops where a run would wait for approval. Nothing is created, booked or sent.'
            : 'The tester sends this call through the same server checks as the agent, and runs it.'}
        </Alert>

        <Section title="Input">
          <ToolInputForm schema={tool.inputSchema} values={values} onChange={setValues} />
          <Accordion
            disableGutters
            elevation={0}
            sx={{
              mt: 2,
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              '&::before': { display: 'none' },
            }}
          >
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Schema the model sees
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ pt: 0 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {tool.description}
              </Typography>
              <JsonBlock value={tool.inputSchema} maxHeight={260} />
            </AccordionDetails>
          </Accordion>
        </Section>

        <Section title="Server checks">
          <ServerChecks checks={serverChecks(tool.kind, { result, error: test.error })} />
        </Section>

        {(result || test.isError) && (
          <Section title="Result">
            {test.isError ? (
              <Alert severity="error">{getErrorMessage(test.error)}</Alert>
            ) : result?.status === 'approval_required' ? (
              <Box
                sx={(theme) => ({
                  p: 2,
                  borderRadius: 2.5,
                  border: 1,
                  borderColor: theme.alpha((theme.vars || theme).palette.warning.main, 0.4),
                  bgcolor: theme.alpha((theme.vars || theme).palette.warning.main, 0.07),
                })}
              >
                <Chip
                  size="small"
                  color="warning"
                  icon={<PauseCircleOutline />}
                  label="Would wait for approval"
                />
                <Typography sx={{ mt: 1.5, fontWeight: 600 }}>{result.summary}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                  In a run, the agent pauses here until someone with approval rights accepts or
                  rejects this exact call. Nothing was changed.
                </Typography>
              </Box>
            ) : result ? (
              <Box sx={{ display: 'grid', gap: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TaskAlt sx={{ fontSize: 19, color: 'success.main' }} />
                  <Typography sx={{ fontWeight: 600 }}>{result.summary}</Typography>
                </Box>
                <JsonBlock value={result.output} />
              </Box>
            ) : null}
          </Section>
        )}
      </Box>

      <Box
        sx={{
          px: 3,
          py: 2,
          display: 'flex',
          gap: 1,
          justifyContent: 'space-between',
          borderTop: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Button
          color="inherit"
          startIcon={<Replay />}
          onClick={() => {
            setValues(toFormValues(tool.example));
            test.reset();
          }}
        >
          Reset
        </Button>
        <Button
          type="submit"
          variant="contained"
          loading={test.isPending}
          startIcon={<PlayArrowRounded />}
        >
          {tool.kind === 'write' ? 'Check without running' : 'Run checks and call'}
        </Button>
      </Box>
    </Box>
  );
}

interface ToolTesterProps {
  tool: Tool | null;
  onClose: () => void;
}

export function ToolTester({ tool, onClose }: ToolTesterProps) {
  return (
    <Drawer
      anchor="right"
      open={Boolean(tool)}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 520 } } } }}
    >
      {tool && <TesterBody key={tool.name} tool={tool} onClose={onClose} />}
    </Drawer>
  );
}
