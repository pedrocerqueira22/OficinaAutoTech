export const errorHandler = (err, req, res, next) => {
  console.error(`[ERRO API] ${req.method} ${req.originalUrl}:`, err);

  // Tratamento de erros específicos do PostgreSQL (pg error codes)
  if (err.code) {
    // 23505: unique_violation (ex: placa duplicada, cpf duplicado)
    if (err.code === '23505') {
      return res.status(409).json({
        erro: 'Registro duplicado',
        detalhe: 'Já existe um registro com os identificadores fornecidos (ex: Placa ou CPF/CNPJ).'
      });
    }

    // 23503: foreign_key_violation (ex: cliente não existe ou ON DELETE RESTRICT)
    if (err.code === '23503') {
      return res.status(400).json({
        erro: 'Violação de integridade referencial',
        detalhe: 'A operação viola vínculos de chave estrangeira (registro inexistente ou em uso).'
      });
    }

    // 23514: check_violation (ex: status inválido, valor negativo)
    if (err.code === '23514') {
      return res.status(400).json({
        erro: 'Violação de regra de dados',
        detalhe: 'Os dados informados não atendem às restrições do banco de dados.'
      });
    }
  }

  // Erros com status customizado lançados pela aplicação
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Erro interno no servidor.';

  res.status(statusCode).json({
    erro: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
