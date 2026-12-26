import { loadConfig } from '../config.js';
import { addDays, todayIn } from '../shared/dates.js';
import { openDatabase } from './connection.js';

// Due dates are relative to today so the demo data never goes stale.
const SAMPLE_ORDERS = [
  ['Hydraulic Pump Assembly', 450, 'In Progress', 2],
  ['Steel Bracket M8', 5000, 'Pending', 5],
  ['Control Panel Housing', 120, 'Pending', 1],
  ['Conveyor Belt Roller', 800, 'In Progress', 9],
  ['Aluminium Heat Sink', 2500, 'Pending', 14],
  ['Gearbox Casing', 60, 'Completed', -3],
  ['Pneumatic Valve', 1000, 'Pending', -1],
  ['Bearing Sleeve 40mm', 3200, 'Pending', 21],
  ['Motor Mount Plate', 300, 'Completed', -8],
  ['Wiring Harness Type C', 750, 'In Progress', 4],
  ['Rubber Gasket Set', 10000, 'Pending', 30],
  ['Precision Shaft 12mm', 220, 'Pending', 7],
];

const config = loadConfig();
const db = openDatabase(config.databasePath);
const { count } = db.prepare('SELECT COUNT(*) AS count FROM orders').get();

if (count > 0) {
  console.log(`Skipped: the database already contains ${count} orders.`);
} else {
  const today = todayIn(config.timeZone);
  const insert = db.prepare(
    'INSERT INTO orders (product_name, quantity, status, due_date) VALUES (?, ?, ?, ?)',
  );
  // One transaction: if any insert fails, closing without COMMIT discards them all.
  db.exec('BEGIN');
  for (const [product, quantity, status, dueInDays] of SAMPLE_ORDERS) {
    insert.run(product, quantity, status, addDays(today, dueInDays));
  }
  db.exec('COMMIT');
  console.log(`Added ${SAMPLE_ORDERS.length} sample orders.`);
}

db.close();
