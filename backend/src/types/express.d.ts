import type { User } from '../models/User';
import type { Workspace } from '../models/Workspace';

declare global {
  namespace Express {
    interface Request {
      user?: User;
      workspace?: Workspace;
    }
  }
}

export {};
