import type { Transaction } from 'sequelize';
import type { RecordSource } from '../constants/crm';

/** Who is writing a record, and inside which transaction. */
export interface RecordActor {
  workspaceId: string;
  userId: string | null;
  source: RecordSource;
  transaction?: Transaction;
}
