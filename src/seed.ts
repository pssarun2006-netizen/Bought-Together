import fs from 'node:fs';
import path from 'node:path';
import { db, initializeDatabase } from './db.js';

initializeDatabase();
const customerCount = (db.prepare('SELECT COUNT(*) AS count FROM customers').get() as { count: number }).count;
if (customerCount === 0) {
  const seed = fs.readFileSync(path.resolve('sql/seed.sql'), 'utf8');
  db.exec(seed);
} else {
  console.log('Database already contains customers; skipping seed data.');
}
console.log('Database seeded at data/recommendations.db');
db.close();
