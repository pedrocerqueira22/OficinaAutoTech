import app from './app.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 AutoTech Center - API REST`);
  console.log(`📍 Servidor ouvindo na porta: http://localhost:${PORT}`);
  console.log(`📊 Painel Web disponível na raiz: http://localhost:${PORT}`);
  console.log(`====================================================`);
});
