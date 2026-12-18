-- ============================================================================
-- PROJETO: AutoTech Center
-- ARQUIVO: 06_seed_pecas_servicos.sql
-- DESCRIÇÃO: Carga inicial de Peças, Serviços e vinculação de itens às OS existentes
-- ============================================================================

-- 1. Inserir Peças (5 peças solicitadas com preços realistas em BRL e estoque)
INSERT INTO oltp.pecas (nome, codigo, preco_venda, estoque)
VALUES
    ('Filtro de óleo', 'PEC-FIL-001', 48.90, 25),
    ('Pastilha de freio (jogo)', 'PEC-FRE-002', 245.00, 14),
    ('Vela de ignição', 'PEC-IGN-003', 62.50, 4),
    ('Correia dentada', 'PEC-MOT-004', 189.00, 8),
    ('Bateria 60Ah', 'PEC-ELE-005', 495.00, 3)
ON CONFLICT (codigo) DO NOTHING;

-- 2. Inserir Serviços (7 serviços solicitados)
INSERT INTO oltp.servicos (nome, descricao, preco)
SELECT v.nome, v.descricao, v.preco
FROM (VALUES
    ('Troca de óleo', 'Substituição completa de óleo lubrificante e inspeção do cárter', 120.00),
    ('Alinhamento e balanceamento', 'Alinhamento 3D da geometria de direção e balanceamento das 4 rodas', 160.00),
    ('Troca de pastilhas de freio', 'Substituição das pastilhas, limpeza de pinças e inspeção de discos', 180.00),
    ('Revisão completa', 'Inspeção geral de motor, suspensão, freios, fluidos e sistema elétrico', 390.00),
    ('Troca de correia dentada', 'Substituição da correia dentada e ajuste de sincronismo do motor', 420.00),
    ('Diagnóstico com scanner', 'Leitura eletrônica de módulos de injeção, ABS, airbag e sensores', 150.00),
    ('Troca de bateria', 'Substituição da bateria com teste de alternador e sistema de partida', 90.00)
) AS v(nome, descricao, preco)
WHERE NOT EXISTS (
    SELECT 1 FROM oltp.servicos s WHERE s.nome = v.nome
);

-- 3. Vincular itens às Ordens de Serviço existentes (apenas se a OS ainda não possuir itens)
DO $$
DECLARE
    v_os RECORD;
    v_peca_filtro INT;
    v_peca_pastilha INT;
    v_peca_correia INT;
    v_peca_bateria INT;
    v_srv_oleo INT;
    v_srv_freio INT;
    v_srv_correia INT;
    v_srv_scanner INT;
    v_srv_alinhamento INT;
    v_idx INT := 0;
BEGIN
    SELECT id INTO v_peca_filtro FROM oltp.pecas WHERE codigo = 'PEC-FIL-001';
    SELECT id INTO v_peca_pastilha FROM oltp.pecas WHERE codigo = 'PEC-FRE-002';
    SELECT id INTO v_peca_correia FROM oltp.pecas WHERE codigo = 'PEC-MOT-004';
    SELECT id INTO v_peca_bateria FROM oltp.pecas WHERE codigo = 'PEC-ELE-005';

    SELECT id INTO v_srv_oleo FROM oltp.servicos WHERE nome = 'Troca de óleo' LIMIT 1;
    SELECT id INTO v_srv_freio FROM oltp.servicos WHERE nome = 'Troca de pastilhas de freio' LIMIT 1;
    SELECT id INTO v_srv_correia FROM oltp.servicos WHERE nome = 'Troca de correia dentada' LIMIT 1;
    SELECT id INTO v_srv_scanner FROM oltp.servicos WHERE nome = 'Diagnóstico com scanner' LIMIT 1;
    SELECT id INTO v_srv_alinhamento FROM oltp.servicos WHERE nome = 'Alinhamento e balanceamento' LIMIT 1;

    FOR v_os IN SELECT id FROM oltp.ordens_servico ORDER BY id LIMIT 3 LOOP
        v_idx := v_idx + 1;

        IF NOT EXISTS (SELECT 1 FROM oltp.itens_os WHERE ordem_servico_id = v_os.id) THEN
            IF v_idx = 1 THEN
                INSERT INTO oltp.itens_os (ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario)
                VALUES
                    (v_os.id, 'PECA', v_peca_correia, NULL, 1, (SELECT preco_venda FROM oltp.pecas WHERE id = v_peca_correia)),
                    (v_os.id, 'PECA', v_peca_filtro, NULL, 1, (SELECT preco_venda FROM oltp.pecas WHERE id = v_peca_filtro)),
                    (v_os.id, 'SERVICO', NULL, v_srv_correia, 1, (SELECT preco FROM oltp.servicos WHERE id = v_srv_correia)),
                    (v_os.id, 'SERVICO', NULL, v_srv_oleo, 1, (SELECT preco FROM oltp.servicos WHERE id = v_srv_oleo));

                UPDATE oltp.pecas SET estoque = estoque - 1 WHERE id IN (v_peca_correia, v_peca_filtro) AND estoque >= 1;
            ELSIF v_idx = 2 THEN
                INSERT INTO oltp.itens_os (ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario)
                VALUES
                    (v_os.id, 'PECA', v_peca_pastilha, NULL, 1, (SELECT preco_venda FROM oltp.pecas WHERE id = v_peca_pastilha)),
                    (v_os.id, 'SERVICO', NULL, v_srv_freio, 1, (SELECT preco FROM oltp.servicos WHERE id = v_srv_freio)),
                    (v_os.id, 'SERVICO', NULL, v_srv_alinhamento, 1, (SELECT preco FROM oltp.servicos WHERE id = v_srv_alinhamento));

                UPDATE oltp.pecas SET estoque = estoque - 1 WHERE id = v_peca_pastilha AND estoque >= 1;
            ELSE
                INSERT INTO oltp.itens_os (ordem_servico_id, tipo, peca_id, servico_id, quantidade, preco_unitario)
                VALUES
                    (v_os.id, 'PECA', v_peca_bateria, NULL, 1, (SELECT preco_venda FROM oltp.pecas WHERE id = v_peca_bateria)),
                    (v_os.id, 'SERVICO', NULL, v_srv_scanner, 1, (SELECT preco FROM oltp.servicos WHERE id = v_srv_scanner));

                UPDATE oltp.pecas SET estoque = estoque - 1 WHERE id = v_peca_bateria AND estoque >= 1;
            END IF;

            -- Recalcular valor_orcamento da OS automaticamente
            UPDATE oltp.ordens_servico os
            SET valor_orcamento = COALESCE((
                SELECT SUM(i.quantidade * i.preco_unitario)
                FROM oltp.itens_os i
                WHERE i.ordem_servico_id = os.id
            ), 0.00)
            WHERE os.id = v_os.id;
        END IF;
    END LOOP;
END $$;

-- 4. Executar ETL para atualizar DW (dim_peca, dim_servico, fato_ordem_servico e fato_item_os)
SELECT dw.sp_executar_etl();
