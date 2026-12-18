import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carregar .env do backend
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ ERRO: DATABASE_URL não encontrada no backend/.env');
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

async function run() {
  try {
    console.log('🔌 Conectando ao PostgreSQL no Neon (SSL ativo)...');
    await client.connect();
    console.log('✅ Conexão estabelecida com sucesso!');

    // 1. Executar 01_schema_oltp.sql
    const sqlOltpPath = path.resolve(__dirname, '../../../database/01_schema_oltp.sql');
    console.log(`\n📄 Lendo e executando ${sqlOltpPath}...`);
    const sqlOltp = fs.readFileSync(sqlOltpPath, 'utf-8');
    await client.query(sqlOltp);
    console.log('✅ Esquema `oltp` criado/atualizado com sucesso!');

    // 2. Executar 02_schema_dw.sql
    const sqlDwPath = path.resolve(__dirname, '../../../database/02_schema_dw.sql');
    console.log(`\n📄 Lendo e executando ${sqlDwPath}...`);
    const sqlDw = fs.readFileSync(sqlDwPath, 'utf-8');
    await client.query(sqlDw);
    console.log('✅ Esquema `dw` criado/atualizado com sucesso!');

    // 3. Listar tabelas criadas em oltp e dw
    console.log('\n🔍 Consultando tabelas criadas nos esquemas `oltp` e `dw`...');
    const resTabelas = await client.query(`
      SELECT 
        table_schema, 
        table_name,
        table_type
      FROM information_schema.tables 
      WHERE table_schema IN ('oltp', 'dw')
      ORDER BY table_schema, table_name;
    `);

    console.log('\n📊 TABELAS NO BANCO NEON:');
    console.table(resTabelas.rows);

    // Listar índices criados
    const resIndices = await client.query(`
      SELECT 
        schemaname,
        tablename,
        indexname
      FROM pg_indexes
      WHERE schemaname IN ('oltp', 'dw')
      ORDER BY schemaname, tablename, indexname;
    `);

    console.log('\n🔑 ÍNDICES NO BANCO NEON:');
    console.table(resIndices.rows);

  } catch (err) {
    console.error('❌ Falha na execução:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
