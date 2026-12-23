import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const databasePath = path.resolve(process.env.RECOMMENDATIONS_DB ?? 'data/recommendations.db');
fs.mkdirSync(path.dirname(databasePath), { recursive: true });

export const db = new Database(databasePath);
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  const schema = fs.readFileSync(path.resolve('sql/schema.sql'), 'utf8');
  db.exec(schema);
}
