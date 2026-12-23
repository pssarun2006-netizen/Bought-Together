import fs from 'node:fs';
import path from 'node:path';
import { db, initializeDatabase } from './db.js';

initializeDatabase();
const customerCount = (db.prepare('SELECT COUNT(*) AS count FROM customers').get() as { count: number }).count;
if (customerCount === 0) {
  const seed = fs.readFileSync(path.resolve('sql/seed.sql'), 'utf8');
  db.exec(seed);
  console.log('Loaded sample orders into data/recommendations.db.');
} else {
  console.log('Skipped sample data because the database already contains customers.');
}
db.close();
