# UNISpace — Release v1.0

Plataforma web que centraliza a reserva dos espaços compartilhados da universidade, evitando conflitos de horário e garantindo o uso equitativo entre estudantes de todos os cursos e faculdades.

---

## Visão Geral do Projeto

A reserva informal de salas de estudo, laboratórios, auditórios e áreas esportivas por papel, planilhas ou mensagens gera conflitos de horário, falta de visibilidade, uso concentrado em poucos cursos e ausência de histórico auditável.

O **UNISpace** resolve esse problema oferecendo uma **plataforma web cliente-servidor** com:
- **Agenda única por espaço** com consulta de disponibilidade em tempo real e filtros por tipo, data, horário e capacidade (`T5`).
- **Reserva atômica anti-conflito (ACID)** que impede dupla confirmação mesmo sob requisições simultâneas (`RN-01`, `RN-10`) e bloqueio físico no PostgreSQL via `EXCLUDE USING gist` (`T6.1`, `T6.2`).
- **Regras de equidade**: cota semanal de 6h e limite de 2 reservas futuras ativas por usuário (`RN-03`), prioridade rotativa semanal entre cursos com janela exclusiva de 24h em horário nobre (`RN-04`) e política de cancelamento com prazo de 2h (`RN-05`).
- **Gestão administrativa completa**: autenticação JWT com e-mail institucional (`RN-02`), CRUD de espaços com soft-delete (`RN-12`), bloqueios soberanos por manutenção com cancelamento em cascata e notificação aos afetados (`RN-06`, `RN-07`), fila de aprovação de reservas especiais (`T9`) e auditoria imutável (`RN-13`).

---

## Capturas de Tela (v1.0)

| Login Institucional (`T01`) | Agenda e Disponibilidade (`T02`) |
|:---:|:---:|
| ![Login UNISpace](docs/img/t01-login.png) | ![Agenda UNISpace](docs/img/t02-consulta-disponibilidade.png) |

| Minhas Reservas (`T05`) | Painel Administrativo de Espaços (`T06`) |
|:---:|:---:|
| ![Minhas Reservas](docs/img/t05-minhas-reservas.png) | ![Admin Espaços](docs/img/t06-gestao-espacos.png) |

Veja todas as capturas e descrições completas em [`docs/interfaces.md`](docs/interfaces.md).

---

## Stack Tecnológica ([ADR-001](docs/arquitetura/adr-001-stack.md))

| Camada | Tecnologia |
|---|---|
| **Frontend** | React 18 + Vite 6 + React Router 6 + Vitest & Testing Library |
| **Backend** | Node.js (>= 18) HTTP API modular em camadas (`routes`, `controllers`, `services`, `repositories`, `validators`, `middlewares`) + JWT |
| **Banco de Dados** | PostgreSQL 15+ (migrações SQL com `btree_gist` e triggers de auditoria em `src/database/migracoes/`) + repositório em memória para execução local imediata |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) executando build + testes de backend e frontend em cada PR |

---

## Estrutura do Repositório

```text
UNISpace/
├── .github/
│   ├── workflows/ci.yml                  # CI automatizado (Backend + Frontend)
│   ├── ISSUE_TEMPLATE/subissue-codigo.md
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/
│   ├── arquitetura/adr-001-stack.md      # Decisão arquitetural da stack (P0.1)
│   ├── casos-de-uso/                     # Especificações detalhadas (CU-02, CU-03, CU-05, Registro)
│   ├── diagramas/                        # Casos de uso (T4), Classes (T15) e Sequência (T16)
│   ├── img/                              # Capturas reais das telas (P3.2)
│   ├── requisitos/                       # Histórias de usuário (T2/T3), Regras de negócio (T13/P0.5), Glossário
│   ├── testes/plano-aceitacao.md         # Plano de aceitação e casos críticos (P3.1)
│   ├── UX/prototipo-telas.md             # Wireframes, User Flows e protótipo navegável (T17)
│   ├── interfaces.md                     # Catálogo visual de telas (Entrega 3 / P3.2)
│   └── planejamento-sprints.md           # Calendário, papéis e backlog completo
├── src/
│   ├── backend/                          # API REST Node.js + suíte de testes unitários e de integração
│   ├── frontend/                         # SPA React + Vite + suíte Vitest
│   └── database/                         # Modelo relacional, migração GiST/auditoria e script de teste SQL
├── README.md
└── CONTRIBUTING.md
```

---

## Como Executar Localmente (Setup Completo)

### Pré-requisitos
- **Node.js >= 18** (recomendado Node 20 LTS)
- **PostgreSQL 15+** *(opcional — necessário apenas para validar a migração SQL; o backend roda localmente em memória com dados seed prontos)*

### 1. Clonar o repositório
```bash
git clone https://github.com/Gruner19/UNISpace.git
cd UNISpace
```

### 2. Iniciar o Backend (`http://localhost:3000`)
```bash
cd src/backend
cp .env.example .env      # Linux/macOS (no Windows: copy .env.example .env)
npm run build             # Verificação de sintaxe
npm test                  # Executa toda a suíte de testes do backend
npm start                 # Inicia a API na porta 3000 (ou npm run dev com --watch)
```
> O backend não requer dependências externas (`npm install` desnecessário).

### 3. Iniciar o Frontend (`http://localhost:5173`)
Em outro terminal:
```bash
cd src/frontend
cp .env.example .env      # Opcional: defina VITE_USE_REAL_AUTH=true para conectar ao backend real
npm install
npm test                  # Executa a suíte Vitest + Testing Library
npm run dev               # Abre a interface em http://localhost:5173
```

### 4. Build de Produção (Frontend)
```bash
cd src/frontend
npm run build             # Gera o bundle otimizado em src/frontend/dist/
npm run preview           # Pré-visualiza o build de produção
```

### 5. Banco de Dados PostgreSQL (Opcional — Migração T6.1)
```bash
psql "$DATABASE_URL" -f src/database/migracoes/001_t6_1_restricao_anti_sobreposicao_e_auditoria.sql
psql "$DATABASE_URL" -f src/database/scripts/testar_concorrencia_e_sobreposicao.sql
```

---

## Credenciais de Demonstração (Seed Local)

| Perfil | E-mail Institucional | Senha |
|---|---|---|
| **Estudante** | `demo@aluno.ufop.edu.br` | `SenhaSegura123!` |
| **Administrador** | `admin@ufop.edu.br` | `AdminSeguro123!` |

Espaços pré-carregados no seed: `espaco-lab-01`, `espaco-sala-01`, `espaco-aud-01`, `espaco-quadra-01`.

---

## Principais Endpoints da API (`/api/v1`)

| Método | Rota | Descrição | Acesso |
|:---:|---|---|---|
| `GET` | `/health` | Verificação de saúde do servidor | Público |
| `POST` | `/api/v1/auth/login` | Autenticação com e-mail institucional e emissão de JWT | Público |
| `POST` | `/api/v1/auth/registrar` | Cadastro de novo usuário institucional | Público |
| `GET` | `/api/v1/espacos` | Lista espaços cadastrados | Autenticado / Público |
| `POST` / `PUT` / `DELETE` | `/api/v1/espacos/:id` | Criar, editar e desativar (soft-delete RN-12) espaços | Administrador |
| `GET` | `/api/v1/espacos/disponibilidade` | Consulta agenda com filtros de data, tipo, capacidade e turno | Público / Autenticado |
| `GET` / `POST` | `/api/v1/reservas` | Listar minhas reservas / Criar reserva atômica (`RN-01`..`RN-13`) | Autenticado |
| `DELETE` / `PUT` | `/api/v1/reservas/:id` (`/cancelar`) | Cancelar reserva (`RN-05`, `RN-11`) e liberar horário | Titular ou Admin |
| `GET` / `POST` | `/api/v1/reservas/pendentes` (`/:id/aprovar`, `/:id/rejeitar`) | Fila de aprovação de reservas especiais (`T9`) | Administrador |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/bloqueios` | Gestão de bloqueios de manutenção com cancelamento em cascata (`RN-06`, `RN-07`) | Administrador |
| `GET` | `/api/v1/cota/saldo` | Saldo da cota semanal de 6h e limite de 2 reservas ativas (`RN-03`) | Autenticado |
| `GET` / `POST` | `/api/v1/prioridades/atual` (`/calcular`) | Consulta e cálculo da prioridade rotativa semanal (`RN-04`) | Público / Admin |
| `GET` | `/api/v1/avisos/afectados` | Consulta avisos disparados por bloqueios ou decisões administrativas | Autenticado |

---

## Fluxo de Trabalho e Contribuição

Consulte [`CONTRIBUTING.md`](CONTRIBUTING.md):
1. Cada tarefa é desenvolvida em branch dedicada (`feature/<tarefa>`).
2. Nenhum commit é feito diretamente em `main`.
3. Todo Pull Request passa por CI (`.github/workflows/ci.yml`) e aprovação do revisor designado antes do merge.

---

## Quadro Kanban e Release

- **Quadro Kanban:** <https://github.com/users/Gruner19/projects/3/views/1>
- **Milestones:** <https://github.com/Gruner19/UNISpace/milestones>
- **Release:** `v1.0`

---

## Integrantes do Grupo

- César Eduardo Paredes Torres
- Jordan Rivaldo Correa García
- Tommy Rodriguez Zavaleta
- Grunner Sánchez Morales
- Fabricio Rodriguez Benitez
- Ryan Alessandro Lazaro Urtecho
