import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1');

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

// Event listener that prints a confirmation when the pool makes its first connection
pool.on('connect', () => {
  console.log('🐘 PostgreSQL connected successfully to Ecom database!');
});

// Export it as a default export so all your controllers can use 'import pool from...'
export default pool;