#!/usr/bin/env node
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, User } = require('../src/models');

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const displayName = process.env.ADMIN_DISPLAY_NAME || 'Administrator';
  if (!username || !password) throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD in the environment');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  await sequelize.authenticate();
  const hash = await bcrypt.hash(password, 12);
  const [user, created] = await User.findOrCreate({
    where: { username },
    defaults: { username, password_hash: hash, display_name: displayName, role: 'ADMIN', is_active: true }
  });
  if (!created) {
    user.password_hash = hash;
    user.display_name = displayName;
    user.role = 'ADMIN';
    user.is_active = true;
    await user.save();
  }
  console.log(`${created ? 'Created' : 'Updated'} admin user: ${user.username}`);
}

main().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(() => sequelize.close());
