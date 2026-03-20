import { Client } from 'pg';

const SQL = `
CREATE TABLE IF NOT EXISTS quest (
  id          varchar(44)  PRIMARY KEY,
  name        varchar(255) NOT NULL,
  type        varchar(255) NOT NULL,
  metadata    jsonb,
  url         varchar(255),
  point       int          NOT NULL DEFAULT 0,
  created_at  timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  timestamp
);

CREATE TABLE IF NOT EXISTS user_quests (
  user_id      varchar(44)  NOT NULL,
  quest_id     varchar(44)  NOT NULL,
  social_id    varchar(255),
  completed_at timestamp,
  PRIMARY KEY (user_id, quest_id),
  CONSTRAINT fk_user_quests_quest FOREIGN KEY (quest_id) REFERENCES quest(id) ON DELETE CASCADE
);
`;

async function migrate() {
  const command = process.argv[2];

  if (command !== 'migrate') {
    console.log('Usage: social-quest migrate');
    console.log('');
    console.log('Env vars:');
    console.log('  DB_HOST      (default: localhost)');
    console.log('  DB_PORT      (default: 5432)');
    console.log('  DB_USERNAME  (default: postgres)');
    console.log('  DB_PASSWORD  (default: postgres)');
    console.log('  DB_DATABASE  (default: social_quest)');
    process.exit(0);
  }

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_DATABASE || 'social_quest',
  });

  try {
    console.log('🔌 Connecting to PostgreSQL...');
    await client.connect();

    console.log('🚀 Running migration...');
    await client.query(SQL);

    console.log('✅ Table "quest" created (or already exists)');
    console.log('✅ Table "user_quests" created (or already exists)');
    console.log('');
    console.log('Migration complete.');
    process.exit(0);
  } catch (err: any) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

migrate();
