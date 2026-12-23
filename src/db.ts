import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('data');
fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(path.join(dataDir, 'recommendations.db'));
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  const schema = fs.readFileSync(path.resolve('sql/schema.sql'), 'utf8');
  db.exec(schema);
}
