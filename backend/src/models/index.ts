import { sequelize } from '../config/database';
import { Booking } from './Booking';
import { BookingResource } from './BookingResource';
import { Contact } from './Contact';
import { Email } from './Email';
import { Run } from './Run';
import { RunStep } from './RunStep';
import { Task } from './Task';
import { ToolPolicy } from './ToolPolicy';
import { User } from './User';
import { Workspace } from './Workspace';

Workspace.initModel(sequelize);
User.initModel(sequelize);
Contact.initModel(sequelize);
Task.initModel(sequelize);
BookingResource.initModel(sequelize);
Booking.initModel(sequelize);
Email.initModel(sequelize);
ToolPolicy.initModel(sequelize);
Run.initModel(sequelize);
RunStep.initModel(sequelize);

Workspace.hasMany(User, { as: 'users', foreignKey: 'workspaceId' });
User.belongsTo(Workspace, { as: 'workspace', foreignKey: 'workspaceId' });

Task.belongsTo(Contact, { as: 'contact', foreignKey: 'contactId' });
Booking.belongsTo(Contact, { as: 'contact', foreignKey: 'contactId' });
Booking.belongsTo(BookingResource, { as: 'resource', foreignKey: 'resourceId' });
Email.belongsTo(Contact, { as: 'contact', foreignKey: 'contactId' });

Run.belongsTo(User, { as: 'createdBy', foreignKey: 'createdById' });
Run.hasMany(RunStep, { as: 'steps', foreignKey: 'runId' });
RunStep.belongsTo(Run, { as: 'run', foreignKey: 'runId' });
RunStep.belongsTo(User, { as: 'decidedBy', foreignKey: 'decidedById' });

export {
  Booking,
  BookingResource,
  Contact,
  Email,
  Run,
  RunStep,
  sequelize,
  Task,
  ToolPolicy,
  User,
  Workspace,
};
