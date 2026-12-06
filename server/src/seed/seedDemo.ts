import 'dotenv/config';
import { resetDemoData } from './demoData';
import { pool } from '../db/pool';

resetDemoData()
  .then(() => {
    console.log('Demo data reset.');
    return pool.end();
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
