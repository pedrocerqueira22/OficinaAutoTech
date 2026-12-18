-- ============================================================================
-- PROJETO: AutoTech Center
-- ARQUIVO: 03_etl.sql
-- DESCRIÇÃO: Procedure e queries de carga (ETL) populando o esquema DW a partir do OLTP
-- ============================================================================

-- Função utilitária para garantir carga de datas na dim_tempo
CREATE OR REPLACE FUNCTION dw.fn_popular_dim_tempo(p_data_inicio DATE, p_data_fim DATE)
RETURNS VOID AS $$
BEGIN
    INSERT INTO dw.dim_tempo (sk_tempo, data, dia, mes, nome_mes, trimestre, ano, dia_semana)
    SELECT
        TO_CHAR(d, 'YYYYMMDD')::INT AS sk_tempo,
        d::DATE AS data,
        EXTRACT(DAY FROM d)::INT AS dia,
        EXTRACT(MONTH FROM d)::INT AS mes,
        TO_CHAR(d, 'TMMonth') AS nome_mes,
        EXTRACT(QUARTER FROM d)::INT AS trimestre,
        EXTRACT(YEAR FROM d)::INT AS ano,
        TO_CHAR(d, 'TMDay') AS dia_semana
    FROM generate_series(p_data_inicio::TIMESTAMP, p_data_fim::TIMESTAMP, '1 day'::interval) d
    ON CONFLICT (sk_tempo) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- Função principal de Execução do ETL
CREATE OR REPLACE FUNCTION dw.sp_executar_etl()
RETURNS JSONB AS $$
DECLARE
    v_total_clientes INT := 0;
    v_total_veiculos INT := 0;
    v_total_pecas INT := 0;
    v_total_servicos INT := 0;
    v_total_fatos INT := 0;
    v_total_itens INT := 0;
    v_min_data DATE;
    v_max_data DATE;
BEGIN
    -- 1. Carga da dim_status
    INSERT INTO dw.dim_status (nome_status)
    VALUES ('Aguardando'), ('Em Manutenção'), ('Finalizado')
    ON CONFLICT (nome_status) DO NOTHING;

    -- 2. Carga / Sincronização da dim_cliente (SCD Tipo 1)
    INSERT INTO dw.dim_cliente (id_origem, nome, cidade_uf)
    SELECT
        c.id,
        c.nome,
        'São Paulo/SP' AS cidade_uf
    FROM oltp.clientes c
    ON CONFLICT (id_origem) DO UPDATE
    SET nome = EXCLUDED.nome,
        cidade_uf = EXCLUDED.cidade_uf;
    GET DIAGNOSTICS v_total_clientes = ROW_COUNT;

    -- 3. Carga / Sincronização da dim_veiculo (SCD Tipo 1)
    INSERT INTO dw.dim_veiculo (id_origem, placa, marca, modelo, ano)
    SELECT
        v.id,
        v.placa,
        v.marca,
        v.modelo,
        v.ano
    FROM oltp.veiculos v
    ON CONFLICT (id_origem) DO UPDATE
    SET placa = EXCLUDED.placa,
        marca = EXCLUDED.marca,
        modelo = EXCLUDED.modelo,
        ano = EXCLUDED.ano;
    GET DIAGNOSTICS v_total_veiculos = ROW_COUNT;

    -- 4. Carga / Sincronização da dim_peca e dim_servico
    INSERT INTO dw.dim_peca (sk_peca, id_origem, codigo, nome)
    VALUES (-1, -1, 'N/A', 'Não se aplica (Serviço)')
    ON CONFLICT (sk_peca) DO NOTHING;

    INSERT INTO dw.dim_peca (id_origem, codigo, nome)
    SELECT p.id, p.codigo, p.nome
    FROM oltp.pecas p
    ON CONFLICT (id_origem) DO UPDATE
    SET codigo = EXCLUDED.codigo,
        nome = EXCLUDED.nome;
    GET DIAGNOSTICS v_total_pecas = ROW_COUNT;

    INSERT INTO dw.dim_servico (sk_servico, id_origem, nome)
    VALUES (-1, -1, 'Não se aplica (Peça)')
    ON CONFLICT (sk_servico) DO NOTHING;

    INSERT INTO dw.dim_servico (id_origem, nome)
    SELECT s.id, s.nome
    FROM oltp.servicos s
    ON CONFLICT (id_origem) DO UPDATE
    SET nome = EXCLUDED.nome;
    GET DIAGNOSTICS v_total_servicos = ROW_COUNT;

    -- 5. Identificar e povoar dim_tempo para todas as datas de entrada e finalização
    SELECT
        COALESCE(MIN(data_entrada::DATE), CURRENT_DATE - INTERVAL '30 days'),
        COALESCE(MAX(COALESCE(data_finalizacao::DATE, CURRENT_DATE)), CURRENT_DATE)
    INTO v_min_data, v_max_data
    FROM oltp.ordens_servico;

    IF v_min_data IS NOT NULL AND v_max_data IS NOT NULL THEN
        PERFORM dw.fn_popular_dim_tempo((v_min_data - INTERVAL '7 days')::DATE, (v_max_data + INTERVAL '30 days')::DATE);
    END IF;

    -- 6. Carga da tabela Fato (fato_ordem_servico)
    INSERT INTO dw.fato_ordem_servico (
        id_origem_os,
        sk_cliente,
        sk_veiculo,
        sk_status,
        sk_tempo_entrada,
        sk_tempo_finalizacao,
        valor_orcamento,
        dias_em_oficina,
        carregado_em
    )
    SELECT
        os.id AS id_origem_os,
        dc.sk_cliente,
        dv.sk_veiculo,
        ds.sk_status,
        TO_CHAR(os.data_entrada, 'YYYYMMDD')::INT AS sk_tempo_entrada,
        CASE
            WHEN os.data_finalizacao IS NOT NULL THEN TO_CHAR(os.data_finalizacao, 'YYYYMMDD')::INT
            ELSE -1
        END AS sk_tempo_finalizacao,
        os.valor_orcamento,
        ROUND(
            (EXTRACT(EPOCH FROM (COALESCE(os.data_finalizacao, CURRENT_TIMESTAMP) - os.data_entrada)) / 86400.0)::NUMERIC,
            2
        ) AS dias_em_oficina,
        CURRENT_TIMESTAMP AS carregado_em
    FROM oltp.ordens_servico os
    JOIN oltp.veiculos v ON os.veiculo_id = v.id
    JOIN dw.dim_cliente dc ON v.cliente_id = dc.id_origem
    JOIN dw.dim_veiculo dv ON v.id = dv.id_origem
    JOIN dw.dim_status ds ON os.status = ds.nome_status
    ON CONFLICT (id_origem_os) DO UPDATE
    SET sk_cliente = EXCLUDED.sk_cliente,
        sk_veiculo = EXCLUDED.sk_veiculo,
        sk_status = EXCLUDED.sk_status,
        sk_tempo_entrada = EXCLUDED.sk_tempo_entrada,
        sk_tempo_finalizacao = EXCLUDED.sk_tempo_finalizacao,
        valor_orcamento = EXCLUDED.valor_orcamento,
        dias_em_oficina = EXCLUDED.dias_em_oficina,
        carregado_em = CURRENT_TIMESTAMP;

    GET DIAGNOSTICS v_total_fatos = ROW_COUNT;

    -- 7. Sincronizar fato_item_os (remover itens deletados no OLTP e fazer upsert dos ativos)
    DELETE FROM dw.fato_item_os fi
    WHERE NOT EXISTS (SELECT 1 FROM oltp.itens_os io WHERE io.id = fi.id_origem_item);

    INSERT INTO dw.fato_item_os (
        id_origem_item,
        sk_os,
        sk_peca,
        sk_servico,
        sk_cliente,
        sk_veiculo,
        sk_tempo,
        tipo,
        quantidade,
        valor_total,
        carregado_em
    )
    SELECT
        io.id AS id_origem_item,
        fos.sk_fato AS sk_os,
        COALESCE(dp.sk_peca, -1) AS sk_peca,
        COALESCE(dsv.sk_servico, -1) AS sk_servico,
        fos.sk_cliente,
        fos.sk_veiculo,
        fos.sk_tempo_entrada AS sk_tempo,
        io.tipo,
        io.quantidade,
        (io.quantidade * io.preco_unitario)::NUMERIC(10, 2) AS valor_total,
        CURRENT_TIMESTAMP AS carregado_em
    FROM oltp.itens_os io
    JOIN dw.fato_ordem_servico fos ON io.ordem_servico_id = fos.id_origem_os
    LEFT JOIN dw.dim_peca dp ON io.tipo = 'PECA' AND io.peca_id = dp.id_origem
    LEFT JOIN dw.dim_servico dsv ON io.tipo = 'SERVICO' AND io.servico_id = dsv.id_origem
    ON CONFLICT (id_origem_item) DO UPDATE
    SET sk_os = EXCLUDED.sk_os,
        sk_peca = EXCLUDED.sk_peca,
        sk_servico = EXCLUDED.sk_servico,
        sk_cliente = EXCLUDED.sk_cliente,
        sk_veiculo = EXCLUDED.sk_veiculo,
        sk_tempo = EXCLUDED.sk_tempo,
        tipo = EXCLUDED.tipo,
        quantidade = EXCLUDED.quantidade,
        valor_total = EXCLUDED.valor_total,
        carregado_em = CURRENT_TIMESTAMP;

    GET DIAGNOSTICS v_total_itens = ROW_COUNT;

    RETURN jsonb_build_object(
        'sucesso', true,
        'mensagem', 'Processo de ETL executado com sucesso.',
        'executado_em', CURRENT_TIMESTAMP,
        'estatisticas', jsonb_build_object(
            'clientes_processados', v_total_clientes,
            'veiculos_processados', v_total_veiculos,
            'pecas_processadas', v_total_pecas,
            'servicos_processados', v_total_servicos,
            'fatos_os_processados', v_total_fatos,
            'fatos_itens_processados', v_total_itens
        )
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- CONSULTAS ANALÍTICAS (Star Schema DW)
-- ============================================================================

-- Consulta 4: Peças mais vendidas
-- SELECT
--     dp.codigo,
--     dp.nome,
--     SUM(fi.quantidade)::INT AS total_vendido,
--     SUM(fi.valor_total)::NUMERIC(10, 2) AS faturamento_total
-- FROM dw.fato_item_os fi
-- JOIN dw.dim_peca dp ON fi.sk_peca = dp.sk_peca
-- WHERE fi.tipo = 'PECA' AND dp.sk_peca <> -1
-- GROUP BY dp.sk_peca, dp.codigo, dp.nome
-- ORDER BY total_vendido DESC, faturamento_total DESC
-- LIMIT 10;

-- Consulta 5: Serviços mais realizados
-- SELECT
--     ds.nome,
--     SUM(fi.quantidade)::INT AS total_realizado,
--     SUM(fi.valor_total)::NUMERIC(10, 2) AS faturamento_total
-- FROM dw.fato_item_os fi
-- JOIN dw.dim_servico ds ON fi.sk_servico = ds.sk_servico
-- WHERE fi.tipo = 'SERVICO' AND ds.sk_servico <> -1
-- GROUP BY ds.sk_servico, ds.nome
-- ORDER BY total_realizado DESC, faturamento_total DESC
-- LIMIT 10;

-- Consulta 6: Faturamento por mês separado em peças e serviços
-- SELECT
--     dt.ano,
--     dt.mes,
--     dt.nome_mes,
--     COALESCE(SUM(CASE WHEN fi.tipo = 'PECA' THEN fi.valor_total ELSE 0 END), 0)::NUMERIC(10, 2) AS faturamento_pecas,
--     COALESCE(SUM(CASE WHEN fi.tipo = 'SERVICO' THEN fi.valor_total ELSE 0 END), 0)::NUMERIC(10, 2) AS faturamento_servicos,
--     COALESCE(SUM(fi.valor_total), 0)::NUMERIC(10, 2) AS faturamento_total
-- FROM dw.fato_item_os fi
-- JOIN dw.dim_tempo dt ON fi.sk_tempo = dt.sk_tempo
-- GROUP BY dt.ano, dt.mes, dt.nome_mes
-- ORDER BY dt.ano DESC, dt.mes DESC;
