import { sequelize } from '../config/database';
import { User } from './User';
import { Workspace } from './Workspace';

Workspace.initModel(sequelize);
User.initModel(sequelize);

Workspace.hasMany(User, { as: 'users', foreignKey: 'workspaceId' });
User.belongsTo(Workspace, { as: 'workspace', foreignKey: 'workspaceId' });

export { sequelize, User, Workspace };
