# 🏎️ AutoTech Center

Sistema web completo de alta performance para oficinas mecânicas automotivas de médio porte. Permite o controle operacional em tempo real de veículos que entram no pátio e acompanhamento de ordens de serviço (OS) através de um quadro Kanban interativo, além de fornecer inteligência analítica baseada em **Data Warehouse (Star Schema)**.

---

## 🛠️ Stack Tecnológica

- **Backend**: Node.js + Express (JavaScript moderno, ES Modules)
- **Banco de Dados**: PostgreSQL na nuvem ([Neon](https://neon.tech)), acessado diretamente via biblioteca `pg` (sem ORM, queries nativas parametrizadas)
- **Frontend**: Single Page Application (HTML5, CSS3 com tema automotivo moderno e Dark Mode, JavaScript ES6 puro com Fetch API e polling a cada 10s)
- **Modelagem de Dados**: Dois esquemas segregados no mesmo banco:
  - `oltp`: Operacional transacional com constraints, índices e integridade referencial.
  - `dw`: Star Schema dimensional com dimensões (`dim_cliente`, `dim_veiculo`, `dim_status`, `dim_tempo`) e tabela fato (`fato_ordem_servico`).

---

## 📐 Modelagem Dimensional (Star Schema)

Abaixo está o diagrama do modelo dimensional implementado no esquema `dw`:

```mermaid
erDiagram
    dim_cliente ||--o{ fato_ordem_servico : "registra OS"
    dim_veiculo ||--o{ fato_ordem_servico : "atende veiculo"
    dim_status  ||--o{ fato_ordem_servico : "classifica"
    dim_tempo   ||--o{ fato_ordem_servico : "data entrada"
    dim_tempo   ||--o{ fato_ordem_servico : "data finalizacao"

    dim_cliente {
        int sk_cliente PK
        int id_origem
        string nome
        string cidade_uf
        timestamp criado_em
    }

    dim_veiculo {
        int sk_veiculo PK
        int id_origem
        string placa
        string marca
        string modelo
        int ano
        timestamp criado_em
    }

    dim_status {
        int sk_status PK
        string nome_status
    }

    dim_tempo {
        int sk_tempo PK
        date data
        int dia
        int mes
        string nome_mes
        int trimestre
        int ano
        string dia_semana
    }

    fato_ordem_servico {
        int sk_fato PK
        int id_origem_os
        int sk_cliente FK
        int sk_veiculo FK
        int sk_status FK
        int sk_tempo_entrada FK
        int sk_tempo_finalizacao FK
        numeric valor_orcamento
        numeric dias_em_oficina
        timestamp carregado_em
    }
```

---

## 🗄️ Como Criar e Configurar o Banco no Neon

1. Acesse [Neon.tech](https://neon.tech/) e crie uma conta gratuita.
2. Crie um novo projeto, por exemplo: `autotech-center`.
3. No painel do Neon, copie a **Connection String** no formato:
   ```env
   postgresql://neondb_owner:SEU_PASSWORD@ep-xyz-123.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. No menu lateral do console Neon, clique em **SQL Editor** e execute os scripts na seguinte ordem:
   - `database/01_schema_oltp.sql`: Cria o esquema operacional `oltp` e tabelas de clientes, veículos e ordens de serviço.
   - `database/02_schema_dw.sql`: Cria o esquema analítico `dw`, tabelas de dimensões e a tabela fato.
   - `database/03_etl.sql`: Cria as funções `fn_popular_dim_tempo` e a procedure `sp_executar_etl()`.
   - `database/04_seed.sql`: Popula dados de demonstração e executa a carga inicial do DW.

---

## 🚀 Instalação e Execução

### 1. Clonar e Configurar Variáveis de Ambiente
Na pasta raiz do projeto:

```bash
cd backend
cp .env.example .env
```

Edite o arquivo `backend/.env` e insira sua string de conexão do Neon:
```env
PORT=3000
DATABASE_URL=postgresql://usuario:senha@ep-xyz-123.us-east-2.aws.neon.tech/neondb?sslmode=require
```

### 2. Instalar Dependências e Iniciar Servidor
```bash
# Dentro da pasta backend/
npm install
npm start
```

Ou em modo desenvolvimento com auto-reload:
```bash
npm run dev
```

Abra o seu navegador em: **[http://localhost:3000](http://localhost:3000)**

---

## 🌐 Endpoints da API REST

### Clientes (`/api/clientes`)
- `GET /api/clientes`: Lista todos os clientes cadastrados.
- `GET /api/clientes/:id`: Obtém detalhes de um cliente específico.
- `POST /api/clientes`: Cadastra novo cliente (`nome`, `cpf_cnpj`, `telefone`, `email`).
- `PUT /api/clientes/:id`: Atualiza dados do cliente.
- `DELETE /api/clientes/:id`: Exclui cliente (bloqueado com 400 se houver veículos vinculados).

### Veículos (`/api/veiculos`)
- `GET /api/veiculos`: Lista todos os veículos cadastrados.
- `GET /api/veiculos?clienteId=1`: Filtra veículos pelo ID do cliente proprietário.
- `GET /api/veiculos/:id`: Obtém detalhes do veículo.
- `POST /api/veiculos`: Cadastra veículo (`cliente_id`, `placa`, `marca`, `modelo`, `ano`, `cor`).
- `PUT /api/veiculos/:id`: Atualiza veículo.
- `DELETE /api/veiculos/:id`: Exclui veículo (bloqueado com 400 se houver ordens de serviço vinculadas).

### Ordens de Serviço (`/api/ordens-servico`)
- `GET /api/ordens-servico`: Lista todas as ordens de serviço.
- `GET /api/ordens-servico?status=Em%20Manuten%C3%A7%C3%A3o`: Filtra OS por status.
- `GET /api/ordens-servico/:id`: Obtém detalhes da OS.
- `POST /api/ordens-servico`: Cria nova OS (`veiculo_id`, `descricao`, `status`, `valor_orcamento`).
- `PUT /api/ordens-servico/:id`: Atualização completa da OS.
- `PATCH /api/ordens-servico/:id/status`: Altera status (`{ "status": "Finalizado" }`). Ao finalizar, preenche automaticamente a `data_finalizacao`.
- `DELETE /api/ordens-servico/:id`: Exclui OS.

### Dashboard Operacional (`/api/dashboard`)
- `GET /api/dashboard`: Retorna indicadores consolidados:
  - `veiculos_no_patio`: Contagem de veículos com OS em andamento.
  - `valor_total_orcado`: Soma de todos os orçamentos.
  - `status_distribuicao`: Distribuição e valores por status.

### Data Warehouse & Relatórios Analíticos (`/api/dw`)
- `POST /api/dw/etl`: Dispara o procedimento de ETL (`dw.sp_executar_etl()`) sincronizando o operacional com o dimensional.
- `GET /api/dw/relatorios/orcamento-mes`: Agrupamento temporal do valor orçado e média por mês/ano.
- `GET /api/dw/relatorios/os-status`: Quantidade de OS, valor e média de dias de permanência na oficina.
- `GET /api/dw/relatorios/top-clientes`: Top 5 clientes por volume financeiro total orçado.

---

## 💻 Recursos do Frontend

1. **Dashboard Operacional & Analítico**:
   - Cards com indicadores em tempo real (veículos no pátio, valor orçado, OS por status).
   - Tabelas analíticas conectadas ao Star Schema (Orçamento por Mês, Média de Dias por Status e Top 5 Clientes).
   - Botão para sincronização manual do ETL em 1 clique.
2. **Quadro Kanban de Ordens de Serviço**:
   - 3 colunas dinâmicas: *Aguardando*, *Em Manutenção* e *Finalizado*.
   - Botão de avanço rápido de fluxo para mover o carro de box e concluir serviço.
3. **Gestão de Veículos e Clientes**:
   - Tabelas completas com pesquisa em tempo real por múltiplos campos.
   - Filtro de veículos por cliente proprietário.
   - Modais responsivos para cadastro e edição.
4. **Atualização em Tempo Real**:
   - Polling automático a cada 10 segundos com indicador visual (*Ao vivo*).

---

## 🧪 Testes Automatizados

Para rodar a suíte de testes de integração da API:
```bash
cd backend
npm test
```
*Observação: Certifique-se de que o servidor esteja em execução na porta 3000 e a variável `DATABASE_URL` esteja apontada para sua instância do Neon.*
