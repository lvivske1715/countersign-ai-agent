export const TASK_STATUSES = ['open', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'normal', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const RECORD_SOURCES = ['manual', 'agent'] as const;
export type RecordSource = (typeof RECORD_SOURCES)[number];

export const BOOKING_LEAD_MINUTES = 30;
