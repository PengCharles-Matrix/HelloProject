// Create or reset an application user. Usage:
//   node create-user.js <username> <password> [role] [display name]
// Role defaults to ADMIN. Requires the users/accounts roles to exist in MySQL.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, User } = require('./src/models');

(async () => {
  const [username, password, role = 'ADMIN', ...rest] = process.argv.slice(2);
  if (!username || !password) {
    console.error('Usage: node create-user.js <username> <password> [ADMIN|ACCOUNTANT|VIEWER] [display name]');
    process.exit(1);
  }
  if (!['ADMIN', 'ACCOUNTANT', 'VIEWER'].includes(role)) {
    console.error('Role must be ADMIN, ACCOUNTANT or VIEWER');
    process.exit(1);
  }
  await sequelize.authenticate();
  const password_hash = await bcrypt.hash(password, 10);
  const display_name = rest.join(' ') || username;
  const [user, created] = await User.findOrCreate({
    where: { username },
    defaults: { username, password_hash, display_name, role, is_active: true },
  });
  if (!created) await user.update({ password_hash, display_name, role, is_active: true });
  console.log(`${created ? 'Created' : 'Updated'} user ${username} (${role})`);
  await sequelize.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
