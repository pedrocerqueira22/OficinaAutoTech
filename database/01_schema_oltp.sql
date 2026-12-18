-- ============================================================================
-- PROJETO: Oficina Mecânica Torque Máximo
-- ARQUIVO: 01_schema_oltp.sql
-- DESCRIÇÃO: Criação do esquema operacional (OLTP), tabelas, constraints e índices
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS oltp;

-- 1. TABELA: clientes
CREATE TABLE IF NOT EXISTS oltp.clientes (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf_cnpj VARCHAR(20) NOT NULL UNIQUE,
    telefone VARCHAR(25) NOT NULL,
    email VARCHAR(120),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. TABELA: veiculos
CREATE TABLE IF NOT EXISTS oltp.veiculos (
    id SERIAL PRIMARY KEY,
    cliente_id INT NOT NULL,
    placa VARCHAR(10) NOT NULL UNIQUE,
    marca VARCHAR(60) NOT NULL,
    modelo VARCHAR(80) NOT NULL,
    ano INT NOT NULL,
    cor VARCHAR(40) NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT fk_veiculos_cliente 
        FOREIGN KEY (cliente_id) 
        REFERENCES oltp.clientes(id) 
        ON DELETE RESTRICT
);

-- 3. TABELA: ordens_servico
CREATE TABLE IF NOT EXISTS oltp.ordens_servico (
    id SERIAL PRIMARY KEY,
    veiculo_id INT NOT NULL,
    descricao TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Aguardando',
    valor_orcamento NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    data_entrada TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    data_finalizacao TIMESTAMP WITH TIME ZONE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT fk_os_veiculo 
        FOREIGN KEY (veiculo_id) 
        REFERENCES oltp.veiculos(id) 
        ON DELETE RESTRICT,
    CONSTRAINT chk_os_status 
        CHECK (status IN ('Aguardando', 'Em Manutenção', 'Finalizado')),
    CONSTRAINT chk_os_valor 
        CHECK (valor_orcamento >= 0)
);

-- ============================================================================
-- ÍNDICES (Desempenho e Integridade Relacional)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_veiculos_cliente_id ON oltp.veiculos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_veiculos_placa ON oltp.veiculos(placa);
CREATE INDEX IF NOT EXISTS idx_ordens_servico_veiculo_id ON oltp.ordens_servico(veiculo_id);
CREATE INDEX IF NOT EXISTS idx_ordens_servico_status ON oltp.ordens_servico(status);
CREATE INDEX IF NOT EXISTS idx_ordens_servico_data_entrada ON oltp.ordens_servico(data_entrada);
