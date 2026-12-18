import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('⚠️  AVISO: DATABASE_URL não definida no ambiente (.env). Conexão com banco falhará se não configurada.');
}

export const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false // Obrigatório para conexões seguras Neon PostgreSQL
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('❌ Erro inesperado no cliente do pool de conexão PostgreSQL:', err.message);
});

export const query = (text, params) => pool.query(text, params);
