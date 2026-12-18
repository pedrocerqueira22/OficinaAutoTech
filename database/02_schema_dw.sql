-- ============================================================================
-- PROJETO: Oficina Mecânica Torque Máximo
-- ARQUIVO: 02_schema_dw.sql
-- DESCRIÇÃO: Criação do esquema analítico (DW), Star Schema (Dimensões e Fato)
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS dw;

-- 1. DIMENSÃO: dim_cliente
CREATE TABLE IF NOT EXISTS dw.dim_cliente (
    sk_cliente SERIAL PRIMARY KEY,
    id_origem INT NOT NULL UNIQUE,
    nome VARCHAR(150) NOT NULL,
    cidade_uf VARCHAR(80) DEFAULT 'Não informado',
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. DIMENSÃO: dim_veiculo
CREATE TABLE IF NOT EXISTS dw.dim_veiculo (
    sk_veiculo SERIAL PRIMARY KEY,
    id_origem INT NOT NULL UNIQUE,
    placa VARCHAR(10) NOT NULL,
    marca VARCHAR(60) NOT NULL,
    modelo VARCHAR(80) NOT NULL,
    ano INT NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. DIMENSÃO: dim_status
CREATE TABLE IF NOT EXISTS dw.dim_status (
    sk_status SERIAL PRIMARY KEY,
    nome_status VARCHAR(30) NOT NULL UNIQUE
);

-- 4. DIMENSÃO: dim_tempo
CREATE TABLE IF NOT EXISTS dw.dim_tempo (
    sk_tempo INT PRIMARY KEY, -- formato YYYYMMDD (ex: 20261126)
    data DATE NOT NULL UNIQUE,
    dia INT NOT NULL,
    mes INT NOT NULL,
    nome_mes VARCHAR(20) NOT NULL,
    trimestre INT NOT NULL,
    ano INT NOT NULL,
    dia_semana VARCHAR(20) NOT NULL
);

-- Inserir registro padrão para data nula/não finalizada na dim_tempo
INSERT INTO dw.dim_tempo (sk_tempo, data, dia, mes, nome_mes, trimestre, ano, dia_semana)
VALUES (-1, '1900-01-01', 1, 1, 'Indefinido', 1, 1900, 'Indefinido')
ON CONFLICT (sk_tempo) DO NOTHING;

-- 5. TABELA FATO: fato_ordem_servico
CREATE TABLE IF NOT EXISTS dw.fato_ordem_servico (
    sk_fato SERIAL PRIMARY KEY,
    id_origem_os INT NOT NULL UNIQUE,
    sk_cliente INT NOT NULL,
    sk_veiculo INT NOT NULL,
    sk_status INT NOT NULL,
    sk_tempo_entrada INT NOT NULL,
    sk_tempo_finalizacao INT NOT NULL,
    valor_orcamento NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    dias_em_oficina NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    carregado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fato_cliente FOREIGN KEY (sk_cliente) REFERENCES dw.dim_cliente(sk_cliente),
    CONSTRAINT fk_fato_veiculo FOREIGN KEY (sk_veiculo) REFERENCES dw.dim_veiculo(sk_veiculo),
    CONSTRAINT fk_fato_status FOREIGN KEY (sk_status) REFERENCES dw.dim_status(sk_status),
    CONSTRAINT fk_fato_tempo_entrada FOREIGN KEY (sk_tempo_entrada) REFERENCES dw.dim_tempo(sk_tempo),
    CONSTRAINT fk_fato_tempo_finalizacao FOREIGN KEY (sk_tempo_finalizacao) REFERENCES dw.dim_tempo(sk_tempo)
);

-- Índices no DW para consultas analíticas de alta performance
CREATE INDEX IF NOT EXISTS idx_fato_cliente ON dw.fato_ordem_servico(sk_cliente);
CREATE INDEX IF NOT EXISTS idx_fato_veiculo ON dw.fato_ordem_servico(sk_veiculo);
CREATE INDEX IF NOT EXISTS idx_fato_status ON dw.fato_ordem_servico(sk_status);
CREATE INDEX IF NOT EXISTS idx_fato_tempo_entrada ON dw.fato_ordem_servico(sk_tempo_entrada);
CREATE INDEX IF NOT EXISTS idx_fato_tempo_finalizacao ON dw.fato_ordem_servico(sk_tempo_finalizacao);
