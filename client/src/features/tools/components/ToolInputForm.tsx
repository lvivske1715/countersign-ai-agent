'use client';

import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  type JsonSchemaProperty,
  type Opening,
  type ToolInputSchema,
  useBookings,
  useContacts,
  useOpenings,
} from '@/api';

export type FormValues = Record<string, string>;

interface FieldProps {
  name: string;
  schema: JsonSchemaProperty;
  required: boolean;
  value: string;
  values: FormValues;
  onChange: (value: string) => void;
}

const humanize = (name: string) =>
  name
    .replace(/Id$/, '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase());

function fieldLabel(name: string, required: boolean) {
  return `${humanize(name)}${required ? '' : ' (optional)'}`;
}

function ContactField({ name, required, value, schema, onChange }: FieldProps) {
  const contacts = useContacts();
  const options = contacts.data ?? [];
  const selected = options.find((c) => c.id === value) ?? null;

  return (
    <Autocomplete
      options={options}
      value={selected}
      loading={contacts.isPending}
      onChange={(_event, contact) => onChange(contact?.id ?? '')}
      getOptionLabel={(contact) => contact.name}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      renderOption={({ key, ...props }, contact) => (
        <Box component="li" key={key} {...props}>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {contact.name}
            </Typography>
            <Typography variant="mono" color="text.secondary" sx={{ fontSize: 11.5 }}>
              {contact.email}
            </Typography>
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={fieldLabel(name, required)}
          helperText={selected ? <IdHint id={selected.id} /> : schema.description}
        />
      )}
    />
  );
}

function IdHint({ id }: { id: string }) {
  return (
    <Typography component="span" variant="mono" sx={{ fontSize: 11 }}>
      {id}
    </Typography>
  );
}

function ResourceField({ name, required, value, schema, onChange }: FieldProps) {
  const bookings = useBookings();

  return (
    <TextField
      select
      label={fieldLabel(name, required)}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      helperText={schema.description}
      slotProps={{ select: { displayEmpty: !required }, inputLabel: { shrink: true } }}
    >
      {!required && <MenuItem value="">Any calendar</MenuItem>}
      {bookings.data?.resources.map((resource) => (
        <MenuItem key={resource.id} value={resource.id}>
          {resource.name}
        </MenuItem>
      ))}
    </TextField>
  );
}

function OpeningField({ name, required, value, values, schema, onChange }: FieldProps) {
  const resourceId = values.resourceId || undefined;
  const openings = useOpenings({ resourceId, days: 7 });
  const options = openings.data?.openings ?? [];
  const selected = options.find((o) => o.startsAt === value) ?? null;

  return (
    <Autocomplete<Opening>
      options={options}
      value={selected}
      loading={openings.isPending}
      onChange={(_event, opening) => onChange(opening?.startsAt ?? '')}
      groupBy={(opening) => opening.label.split(',')[0]!}
      getOptionLabel={(opening) =>
        resourceId ? opening.label : `${opening.label} · ${opening.resourceName}`
      }
      isOptionEqualToValue={(a, b) => a.startsAt === b.startsAt && a.resourceId === b.resourceId}
      renderInput={(params) => (
        <TextField
          {...params}
          label={fieldLabel(name, required)}
          helperText={
            value && !selected
              ? 'No longer an opening: someone may have booked it. Pick another.'
              : (schema.description ?? 'Openings in the next 7 days')
          }
          error={Boolean(value && !selected && !openings.isPending)}
        />
      )}
    />
  );
}

function GenericField({ name, schema, required, value, onChange }: FieldProps) {
  const label = fieldLabel(name, required);

  if (schema.enum) {
    return (
      <TextField
        select
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        helperText={schema.description}
        slotProps={{ select: { displayEmpty: !required }, inputLabel: { shrink: true } }}
      >
        {!required && <MenuItem value="">Not set</MenuItem>}
        {schema.enum.map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </TextField>
    );
  }

  const numeric = schema.type === 'integer' || schema.type === 'number';
  const long = (schema.maxLength ?? 0) >= 1000;

  return (
    <TextField
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      type={numeric ? 'number' : schema.format === 'date' ? 'date' : 'text'}
      multiline={long}
      minRows={long ? 4 : undefined}
      helperText={schema.description}
      slotProps={{
        inputLabel: schema.format === 'date' ? { shrink: true } : undefined,
        htmlInput: numeric ? { min: schema.minimum, max: schema.maximum } : undefined,
      }}
    />
  );
}

/** Picks a friendlier control for the id fields the tools share; anything else is generic. */
function fieldFor(name: string, schema: JsonSchemaProperty) {
  if (name === 'contactId' && schema.format === 'uuid') {
    return ContactField;
  }

  if (name === 'resourceId' && schema.format === 'uuid') {
    return ResourceField;
  }

  if (name === 'startsAt' && schema.format === 'date-time') {
    return OpeningField;
  }

  return GenericField;
}

interface ToolInputFormProps {
  schema: ToolInputSchema;
  values: FormValues;
  onChange: (values: FormValues) => void;
}

export function ToolInputForm({ schema, values, onChange }: ToolInputFormProps) {
  const required = new Set(schema.required ?? []);
  const entries = Object.entries(schema.properties);

  if (entries.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        This tool takes no input.
      </Typography>
    );
  }

  return (
    <Box sx={{ display: 'grid', gap: 2.25 }}>
      {entries.map(([name, property]) => {
        const Field = fieldFor(name, property);

        return (
          <Field
            key={name}
            name={name}
            schema={property}
            required={required.has(name)}
            value={values[name] ?? ''}
            values={values}
            onChange={(value) => {
              const next = { ...values, [name]: value };

              // A new calendar invalidates the chosen opening.
              if (name === 'resourceId' && 'startsAt' in schema.properties) {
                next.startsAt = '';
              }

              onChange(next);
            }}
          />
        );
      })}
    </Box>
  );
}

/** Example input (any JSON) → form strings. */
export function toFormValues(example: Record<string, unknown>): FormValues {
  return Object.fromEntries(
    Object.entries(example).map(([key, value]) => [key, value == null ? '' : String(value)]),
  );
}

/** Form strings → tool input: numbers parsed, empty optional fields left out. */
export function toToolInput(schema: ToolInputSchema, values: FormValues) {
  const input: Record<string, unknown> = {};

  for (const [name, property] of Object.entries(schema.properties)) {
    const raw = values[name] ?? '';

    if (raw.trim() === '') {
      continue;
    }

    input[name] = property.type === 'integer' || property.type === 'number' ? Number(raw) : raw;
  }

  return input;
}
