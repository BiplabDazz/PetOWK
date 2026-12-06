require('dotenv').config();
const { Client } = require('pg');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
async function migrate() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(readFileSync(join(__dirname, '../migrations/001_init.sql'), 'utf8'));
    console.log('Initial schema applied successfully.');
  } finally { await client.end(); }
}
migrate().catch(() => { console.error('Migration failed. Check database connectivity, credentials and schema permissions.'); process.exitCode = 1; });
