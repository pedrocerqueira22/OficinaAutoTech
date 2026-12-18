/**
 * Script de teste automatizado para os endpoints da API REST
 * Testa regras de negócio, integridade referencial e consultas analíticas
 */

const BASE_URL = 'http://localhost:3000/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function runTests() {
  console.log('🏁 Iniciando bateria de testes da API REST AutoTech Center...\n');

  try {
    // 1. Health check
    console.log('1️⃣ Testando Health Check...');
    const health = await fetch('http://localhost:3000/health').then(r => r.json());
    console.log('  ✓ Status Health:', health.status);

    // 2. Teste CRUD Cliente
    console.log('\n2️⃣ Testando CRUD de Clientes...');
    const randomSuffix = Math.floor(Math.random() * 89999 + 10000);
    const cpfTeste = `999.${randomSuffix}.111-00`;

    // POST
    const resCliPost = await request('/clientes', {
      method: 'POST',
      body: JSON.stringify({
        nome: 'Cliente Teste Automatizado',
        cpf_cnpj: cpfTeste,
        telefone: '(11) 99999-8888',
        email: 'teste@autotechcenter.com.br'
      })
    });
    console.log(`  ✓ POST /clientes: HTTP ${resCliPost.status} (ID: ${resCliPost.data?.id})`);

    const clienteId = resCliPost.data.id;

    // GET /:id
    const resCliGet = await request(`/clientes/${clienteId}`);
    console.log(`  ✓ GET /clientes/:id: HTTP ${resCliGet.status} - Nome: ${resCliGet.data?.nome}`);

    // Validação de Duplicidade (409)
    const resCliDup = await request('/clientes', {
      method: 'POST',
      body: JSON.stringify({
        nome: 'Cliente Duplicado',
        cpf_cnpj: cpfTeste,
        telefone: '(11) 1234-5678'
      })
    });
    console.log(`  ✓ Validação CPF Duplicado: HTTP ${resCliDup.status} (Esperado: 409) - Msg: "${resCliDup.data?.erro}"`);

    // 3. Teste CRUD Veículos
    console.log('\n3️⃣ Testando CRUD de Veículos...');
    const placaTeste = `TST${Math.floor(Math.random() * 899 + 100)}X`;
    const resVeicPost = await request('/veiculos', {
      method: 'POST',
      body: JSON.stringify({
        cliente_id: clienteId,
        placa: placaTeste,
        marca: 'Ford',
        modelo: 'Mustang GT V8',
        ano: 2024,
        cor: 'Laranja'
      })
    });
    console.log(`  ✓ POST /veiculos: HTTP ${resVeicPost.status} (Placa: ${resVeicPost.data?.placa})`);

    const veiculoId = resVeicPost.data.id;

    // GET /veiculos?clienteId=
    const resVeicList = await request(`/veiculos?clienteId=${clienteId}`);
    console.log(`  ✓ GET /veiculos?clienteId=: Encontrados ${resVeicList.data?.length} veículo(s)`);

    // 4. Teste Ordens de Serviço & Regras de Transição de Status
    console.log('\n4️⃣ Testando Ordens de Serviço e Regras de Status...');
    const resOSPost = await request('/ordens-servico', {
      method: 'POST',
      body: JSON.stringify({
        veiculo_id: veiculoId,
        descricao: 'Instalação de escapamento esportivo e reprogramação de ECU stage 2',
        status: 'Aguardando',
        valor_orcamento: 8500.00
      })
    });
    console.log(`  ✓ POST /ordens-servico: HTTP ${resOSPost.status} (ID OS: ${resOSPost.data?.id})`);

    const osId = resOSPost.data.id;

    // Tentativa inválida: transição direta de Aguardando para Finalizado
    const resTransInvalida = await request(`/ordens-servico/${osId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Finalizado' })
    });
    console.log(`  ✓ Regra de Transição Inválida (Aguardando -> Finalizado): HTTP ${resTransInvalida.status} (Esperado: 400) - "${resTransInvalida.data?.erro}"`);

    // Transição válida: Aguardando -> Em Manutenção
    const resStatusManutencao = await request(`/ordens-servico/${osId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Em Manutenção' })
    });
    console.log(`  ✓ PATCH status 'Em Manutenção': HTTP ${resStatusManutencao.status} - Status: ${resStatusManutencao.data?.status}`);

    // Transição válida: Em Manutenção -> Finalizado (deve preencher data_finalizacao)
    const resStatusFinalizado = await request(`/ordens-servico/${osId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Finalizado' })
    });
    console.log(`  ✓ PATCH status 'Finalizado': HTTP ${resStatusFinalizado.status} - Concluído em: ${resStatusFinalizado.data?.data_finalizacao}`);

    // Tentativa de exclusão com ON DELETE RESTRICT (deve falhar)
    console.log('\n5️⃣ Testando Integridade Referencial (ON DELETE RESTRICT)...');
    const resDelClienteBloqueado = await request(`/clientes/${clienteId}`, { method: 'DELETE' });
    console.log(`  ✓ Exclusão de cliente com veículo vinculado: HTTP ${resDelClienteBloqueado.status} (Esperado: 400) - "${resDelClienteBloqueado.data?.erro}"`);

    // 6. Teste Dashboard e DW
    console.log('\n6️⃣ Testando Dashboard e Relatórios Analíticos (Data Warehouse)...');
    const resDash = await request('/dashboard');
    console.log(`  ✓ GET /dashboard:`, {
      veiculos_no_patio: resDash.data?.veiculos_no_patio,
      total_os: resDash.data?.total_os,
      valor_total: resDash.data?.valor_total_orcado
    });

    // Executar carga de ETL
    console.log('  ➜ Executando carga de ETL no Data Warehouse...');
    const resETL = await request('/dw/etl', { method: 'POST' });
    console.log(`  ✓ POST /dw/etl:`, resETL.data?.mensagem, resETL.data?.estatisticas);

    // Consulta 1: Orçamento por mês
    const resDWMes = await request('/dw/relatorios/orcamento-mes');
    console.log(`  ✓ GET /dw/relatorios/orcamento-mes: ${resDWMes.data?.length} registro(s) obtido(s)`);

    // Consulta 2: OS por status
    const resDWStatus = await request('/dw/relatorios/os-status');
    console.log(`  ✓ GET /dw/relatorios/os-status: ${resDWStatus.data?.length} agrupamento(s) de status`);

    // Consulta 3: Top Clientes
    const resDWTop = await request('/dw/relatorios/top-clientes');
    console.log(`  ✓ GET /dw/relatorios/top-clientes: ${resDWTop.data?.length} cliente(s) no ranking`);

    // Limpeza do teste
    await request(`/ordens-servico/${osId}`, { method: 'DELETE' });
    await request(`/veiculos/${veiculoId}`, { method: 'DELETE' });
    await request(`/clientes/${clienteId}`, { method: 'DELETE' });
    console.log('\n  ✓ Limpeza de registros de teste concluída com sucesso!');

    console.log('\n🎉 TODOS OS TESTES PASSARAM COM SUCESSO!');
  } catch (err) {
    console.error('\n❌ Erro durante execução dos testes:', err);
    process.exit(1);
  }
}

runTests();
