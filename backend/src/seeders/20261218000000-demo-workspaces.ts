import { env } from '../config/env';
import type { Seeder } from '../config/umzug';
import { DEMO_WORKSPACES } from '../constants/demo';
import { User, Workspace } from '../models';
import { hashPassword } from '../services/password.service';

export const up: Seeder = async () => {
  const passwordHash = await hashPassword(env.DEMO_PASSWORD);

  for (const { users, ...workspaceData } of DEMO_WORKSPACES) {
    const [workspace] = await Workspace.findOrCreate({
      where: { slug: workspaceData.slug },
      defaults: workspaceData,
    });

    for (const userData of users) {
      await User.findOrCreate({
        where: { email: userData.email },
        defaults: { ...userData, workspaceId: workspace.id, passwordHash },
      });
    }

    console.log(`Workspace ready: ${workspace.name} (${users.length} users)`);
  }
};

export const down: Seeder = async () => {
  await Workspace.destroy({ where: { slug: DEMO_WORKSPACES.map((ws) => ws.slug) } });
};
