-- ============================================================================
-- PROJETO: AutoTech Center
-- ARQUIVO: 05_pecas_servicos.sql
-- DESCRIÇÃO: Controle de Peças, Serviços e Itens das Ordens de Serviço (OLTP + DW)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ESQUEMA OLTP
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS oltp.pecas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    preco_venda NUMERIC(10, 2) NOT NULL CHECK (preco_venda >= 0),
    estoque INT NOT NULL DEFAULT 0 CHECK (estoque >= 0),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS oltp.servicos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT,
    preco NUMERIC(10, 2) NOT NULL CHECK (preco >= 0),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS oltp.itens_os (
    id SERIAL PRIMARY KEY,
    ordem_servico_id INT NOT NULL,
    tipo VARCHAR(15) NOT NULL CHECK (tipo IN ('PECA', 'SERVICO')),
    peca_id INT NULL,
    servico_id INT NULL,
    quantidade INT NOT NULL CHECK (quantidade > 0),
    preco_unitario NUMERIC(10, 2) NOT NULL CHECK (preco_unitario >= 0),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT fk_itens_os_os
        FOREIGN KEY (ordem_servico_id)
        REFERENCES oltp.ordens_servico(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_itens_os_peca
        FOREIGN KEY (peca_id)
        REFERENCES oltp.pecas(id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_itens_os_servico
        FOREIGN KEY (servico_id)
        REFERENCES oltp.servicos(id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_itens_os_tipo_ref
        CHECK (
            (tipo = 'PECA' AND peca_id IS NOT NULL AND servico_id IS NULL)
            OR
            (tipo = 'SERVICO' AND servico_id IS NOT NULL AND peca_id IS NULL)
        )
);

CREATE INDEX IF NOT EXISTS idx_pecas_codigo ON oltp.pecas(codigo);
CREATE INDEX IF NOT EXISTS idx_itens_os_ordem_servico_id ON oltp.itens_os(ordem_servico_id);
CREATE INDEX IF NOT EXISTS idx_itens_os_peca_id ON oltp.itens_os(peca_id);
CREATE INDEX IF NOT EXISTS idx_itens_os_servico_id ON oltp.itens_os(servico_id);

-- ----------------------------------------------------------------------------
-- 2. ESQUEMA DW (DIMENSIONAL)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dw.dim_peca (
    sk_peca SERIAL PRIMARY KEY,
    id_origem INT NOT NULL UNIQUE,
    codigo VARCHAR(50) NOT NULL,
    nome VARCHAR(150) NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO dw.dim_peca (sk_peca, id_origem, codigo, nome)
VALUES (-1, -1, 'N/A', 'Não se aplica (Serviço)')
ON CONFLICT (sk_peca) DO NOTHING;

CREATE TABLE IF NOT EXISTS dw.dim_servico (
    sk_servico SERIAL PRIMARY KEY,
    id_origem INT NOT NULL UNIQUE,
    nome VARCHAR(150) NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO dw.dim_servico (sk_servico, id_origem, nome)
VALUES (-1, -1, 'Não se aplica (Peça)')
ON CONFLICT (sk_servico) DO NOTHING;

CREATE TABLE IF NOT EXISTS dw.fato_item_os (
    sk_fato_item SERIAL PRIMARY KEY,
    id_origem_item INT NOT NULL UNIQUE,
    sk_os INT NOT NULL,
    sk_peca INT NOT NULL,
    sk_servico INT NOT NULL,
    sk_cliente INT NOT NULL,
    sk_veiculo INT NOT NULL,
    sk_tempo INT NOT NULL,
    tipo VARCHAR(15) NOT NULL,
    quantidade INT NOT NULL,
    valor_total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    carregado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fato_item_os FOREIGN KEY (sk_os) REFERENCES dw.fato_ordem_servico(sk_fato) ON DELETE CASCADE,
    CONSTRAINT fk_fato_item_peca FOREIGN KEY (sk_peca) REFERENCES dw.dim_peca(sk_peca),
    CONSTRAINT fk_fato_item_servico FOREIGN KEY (sk_servico) REFERENCES dw.dim_servico(sk_servico),
    CONSTRAINT fk_fato_item_cliente FOREIGN KEY (sk_cliente) REFERENCES dw.dim_cliente(sk_cliente),
    CONSTRAINT fk_fato_item_veiculo FOREIGN KEY (sk_veiculo) REFERENCES dw.dim_veiculo(sk_veiculo),
    CONSTRAINT fk_fato_item_tempo FOREIGN KEY (sk_tempo) REFERENCES dw.dim_tempo(sk_tempo)
);

CREATE INDEX IF NOT EXISTS idx_fato_item_os ON dw.fato_item_os(sk_os);
CREATE INDEX IF NOT EXISTS idx_fato_item_peca ON dw.fato_item_os(sk_peca);
CREATE INDEX IF NOT EXISTS idx_fato_item_servico ON dw.fato_item_os(sk_servico);
CREATE INDEX IF NOT EXISTS idx_fato_item_tempo ON dw.fato_item_os(sk_tempo);
