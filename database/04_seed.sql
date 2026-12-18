-- ============================================================================
-- PROJETO: Oficina Mecânica Torque Máximo
-- ARQUIVO: 04_seed.sql
-- DESCRIÇÃO: Dados de exemplo para inicialização e testes do sistema
-- ============================================================================

-- 1. Inserção de Clientes
INSERT INTO oltp.clientes (nome, cpf_cnpj, telefone, email)
VALUES
    ('Carlos Eduardo Silva', '123.456.789-00', '(11) 98765-4321', 'carlos.silva@email.com'),
    ('Mariana Albuquerque Santos', '234.567.890-11', '(11) 97654-3210', 'mariana.santos@email.com'),
    ('Transportes Rápidos LTDA', '12.345.678/0001-90', '(11) 3456-7890', 'contato@rapidos.com.br'),
    ('Roberto Mendes de Oliveira', '345.678.901-22', '(11) 96543-2109', 'roberto.oliveira@email.com'),
    ('Fernanda Lima Castro', '456.789.012-33', '(11) 95432-1098', 'fernanda.castro@email.com'),
    ('Lucas Gabriel Pereira', '567.890.123-44', '(11) 94321-0987', 'lucas.pereira@email.com')
ON CONFLICT (cpf_cnpj) DO NOTHING;

-- 2. Inserção de Veículos vinculados aos Clientes
INSERT INTO oltp.veiculos (cliente_id, placa, marca, modelo, ano, cor)
VALUES
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '123.456.789-00'), 'ABC1D23', 'Toyota', 'Corolla 2.0 XEi', 2021, 'Prata'),
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '234.567.890-11'), 'BRA2E19', 'Honda', 'Civic Touring', 2020, 'Preto'),
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '12.345.678/0001-90'), 'LOG9X88', 'Mercedes-Benz', 'Sprinter 415 CDI', 2019, 'Branco'),
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '12.345.678/0001-90'), 'CAR4T56', 'Renault', 'Master Furgão', 2022, 'Prata'),
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '345.678.901-22'), 'FOX7J89', 'Volkswagen', 'Golf GTI 2.0', 2018, 'Vermelho'),
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '456.789.012-33'), 'JEE3M44', 'Jeep', 'Compass Longitude', 2023, 'Cinza'),
    ((SELECT id FROM oltp.clientes WHERE cpf_cnpj = '567.890.123-44'), 'HYU5K67', 'Hyundai', 'HB20 1.0 Turbo', 2022, 'Azul')
ON CONFLICT (placa) DO NOTHING;

-- 3. Inserção de Ordens de Serviço (com diferentes status, valores e datas)
INSERT INTO oltp.ordens_servico (veiculo_id, descricao, status, valor_orcamento, data_entrada, data_finalizacao)
VALUES
    -- OS 1: Finalizada no passado recente
    ((SELECT id FROM oltp.veiculos WHERE placa = 'ABC1D23'), 
     'Revisão dos 50.000 km, troca de óleo 0W20 sintético, filtro de óleo, filtro de combustível e alinhamento/balanceamento computadorizado.', 
     'Finalizado', 
     1250.00, 
     CURRENT_TIMESTAMP - INTERVAL '15 days', 
     CURRENT_TIMESTAMP - INTERVAL '13 days'),

    -- OS 2: Finalizada no mês corrente
    ((SELECT id FROM oltp.veiculos WHERE placa = 'LOG9X88'), 
     'Troca de pastilhas de freio dianteiras e traseiras, retífica de discos e substituição de fluído de freio DOT 4.', 
     'Finalizado', 
     2800.00, 
     CURRENT_TIMESTAMP - INTERVAL '10 days', 
     CURRENT_TIMESTAMP - INTERVAL '8 days'),

    -- OS 3: Em Manutenção (no pátio)
    ((SELECT id FROM oltp.veiculos WHERE placa = 'BRA2E19'), 
     'Diagnóstico de ruído na suspensão dianteira. Troca de amortecedores, bieletas, buchas da barra estabilizadora e alinhamento 3D.', 
     'Em Manutenção', 
     3400.00, 
     CURRENT_TIMESTAMP - INTERVAL '3 days', 
     NULL),

    -- OS 4: Em Manutenção (no pátio)
    ((SELECT id FROM oltp.veiculos WHERE placa = 'FOX7J89'), 
     'Troca do kit de embreagem, descarbonização de válvulas e substituição da correia dentada.', 
     'Em Manutenção', 
     4650.00, 
     CURRENT_TIMESTAMP - INTERVAL '2 days', 
     NULL),

    -- OS 5: Aguardando aprovação/início (no pátio)
    ((SELECT id FROM oltp.veiculos WHERE placa = 'JEE3M44'), 
     'Higienização de ar-condicionado, troca de filtro de cabine e revisão do sistema elétrico.', 
     'Aguardando', 
     890.00, 
     CURRENT_TIMESTAMP - INTERVAL '1 day', 
     NULL),

    -- OS 6: Aguardando aprovação/início (no pátio)
    ((SELECT id FROM oltp.veiculos WHERE placa = 'CAR4T56'), 
     'Revisão geral do sistema de injeção diesel, limpeza de bicos injetores e teste de bomba de alta pressão.', 
     'Aguardando', 
     3900.00, 
     CURRENT_TIMESTAMP - INTERVAL '6 hours', 
     NULL)
ON CONFLICT DO NOTHING;

-- 4. Executar carga inicial do ETL para já povoar o Data Warehouse
SELECT dw.sp_executar_etl();
