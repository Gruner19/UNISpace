# UNISpace — Release v1.0

Plataforma web que centraliza a reserva dos espaços compartilhados da universidade, evitando conflitos de horário e garantindo o uso equitativo entre estudantes de todos os cursos e faculdades.

---

## Visão Geral do Projeto

A reserva informal de salas de estudo, laboratórios, auditórios e áreas esportivas por papel, planilhas ou mensagens gera conflitos de horário, falta de visibilidade, uso concentrado em poucos cursos e ausência de histórico auditável.

O **UNISpace** resolve esse problema oferecendo uma **plataforma web cliente-servidor** com:
- **Agenda única por espaço** com consulta de disponibilidade em tempo real e filtros por tipo, data, horário e capacidade.
- **Reserva atômica anti-conflito (ACID)** que impede dupla confirmação mesmo sob requisições simultâneas (RN-01, RN-10) via advisory locks no PostgreSQL.
- **Regras de equidade**: cota semanal de 6h e limite de 2 reservas futuras ativas por usuário (RN-03), prioridade rotativa semanal entre cursos com janela exclusiva de 24h em horário nobre (RN-04) e política de cancelamento com prazo de 2h (RN-05).
- **Gestão administrativa completa**: autenticação JWT com e-mail institucional (RN-02), CRUD de espaços com soft-delete (RN-12), bloqueios soberanos por manutenção com cancelamento em cascata e notificação aos afetados (RN-06, RN-07), fila de aprovação de reservas especiais e auditoria imutável (RN-13).
- **Relatórios de uso** para gestão (T10): agregação por espaço/tipo/período, gráfico de barras e tabela detalhada.
- **Histórico de reservas** (T7.3): visualização de reservas passadas, canceladas e rejeitadas com filtros.

---

## Stack Tecnológica ([ADR-001](docs/arquitetura/adr-001-stack.md))

| Camada | Tecnologia |
|---|---|
| **Frontend** | React 18 + Vite 6 + React Router 6 + Vitest & Testing Library |
| **Backend** | Node.js (>= 18) HTTP API modular em camadas (`controllers`, `services`, `repositories`, `validators`, `middlewares`) + JWT |
| **Banco de Dados** | PostgreSQL 16 (migrações SQL + triggers de auditoria + advisory locks) + repositório em memória para testes |
| **Deploy** | Docker Compose (PostgreSQL + Backend + Frontend) — **single command** |

---

## Estrutura do Repositório

```text
UNISpace/
├── .github/
│   ├── ISSUE_TEMPLATE/subissue-codigo.md
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/
│   ├── arquitetura/
│   │   ├── adr-001-stack.md              # Decisão arquitetural da stack
│   │   └── requisitos-nao-funcionais.md  # 73 RNFs categorizados
│   ├── casos-de-uso/                     # CU detalhados (consultar, manutenção, registrar, reservar)
│   ├── diagramas/                        # Classes, Sequência reserva
│   ├── entrega/
│   │   └── relatorio-final.md            # Relatório final MVP
│   ├── apresentacao/
│   │   └── apresentacao-ensaio.md        # Roteiro 15min + demo 5min
│   ├── qa/
│   │   ├── plano-testes-aceitacao.md     # 28 cenários TA-01..TA-28
│   │   └── revisao-consistencia.md       # Matrizes + 8 inconsistências
│   ├── requisitos/
│   │   ├── casos-uso/
│   │   │   └── t10-gerar-relatorio-uso.md
│   │   ├── glossario.md
│   │   ├── historias-usuario-alta.md
│   │   ├── historias-usuario-media-baixa.md
│   │   └── regras-de-negocio.md          # 15 RNs
│   ├── testes/plano-aceitacao.md
│   ├── UX/prototipo-telas.md
│   ├── interfaces.md
│   ├── planejamento-sprints.md
│   └── figma-mcp-integration.md
├── src/
│   ├── backend/                          # API REST Node.js + 89 testes
│   ├── frontend/                         # SPA React + 55 testes Vitest
│   └── database/
│       ├── migracoes/000_esquema_base.sql
│       ├── migracoes/README.md
│       └── modelo/modelo-relacional.md
├── .dockerignore
├── .gitignore
├── .editorconfig
├── docker-compose.yml                    # 3 serviços: postgres, backend, frontend
├── AGENTS.md
├── CONTRIBUTING.md
└── README.md
```

---

## Como Executar (Deploy Único Comando)

### Com Docker (Recomendado — Produção/Dev)

```bash
git clone https://github.com/Gruner19/UNISpace.git
cd UNISpace
docker compose up --build -d
# PostgreSQL:5432 | Backend:3000 | Frontend:5173
```

**Health checks:**
```bash
curl http://localhost:3000/health
# {"sucesso":true,"status":"ok","modo":"postgresql"}
curl http://localhost:5173
```

### Local (Sem Docker — Backend em Memória)

**Backend (`http://localhost:3000`):**
```bash
cd src/backend
cp .env.example .env
npm test        # 89 testes
npm run dev     # --watch
```

**Frontend (`http://localhost:5173`):**
```bash
cd src/frontend
npm install
npm test        # 55 testes
npm run dev
```

---

## Credenciais de Demonstração (Seed Automático)

| Perfil | E-mail Institucional | Senha |
|---|---|---|
| **Estudante** | `demo@aluno.ufop.edu.br` | `SenhaSegura123!` |
| **Administrador** | `admin@ufop.edu.br` | `AdminSeguro123!` |

Espaços seedados: `espaco-lab-01`, `espaco-sala-01`, `espaco-aud-01`, `espaco-quadra-01`.

---

## Principais Endpoints da API (`/api/v1`)

| Método | Rota | Descrição | Acesso |
|:---:|---|---|---|
| `GET` | `/health` | Health check | Público |
| `POST` | `/auth/login` | Login JWT | Público |
| `POST` | `/auth/registrar` | Registro usuário | Público |
| `GET` | `/espacos` | Catálogo espaços ativos | Público |
| `GET` | `/espacos/disponibilidade` | Consulta agenda (data, horário, tipo, capacidade) | Público |
| `POST` | `/reservas` | Criar reserva (validações RN-01..RN-13) | Autenticado |
| `GET` | `/reservas` | Minhas reservas ativas | Autenticado |
| `GET` | `/reservas?historico=true` | **Histórico completo** (canceladas, rejeitadas) | Autenticado |
| `DELETE` | `/reservas/:id` | Cancelar ≥2h (devolve cota) | Titular/Admin |
| `PUT` | `/reservas/:id/cancelar` | Cancelar <2h (mantém cota) | Titular/Admin |
| `GET` | `/reservas/pendentes` | Fila aprovação reservas especiais | Admin |
| `POST` | `/reservas/:id/aprovar` | Aprovar reserva pendente | Admin |
| `POST` | `/reservas/:id/rejeitar` | Rejeitar reserva pendente | Admin |
| `POST/GET/PUT/DELETE` | `/bloqueios` | Bloqueios manutenção (cascata RN-06/07) | Admin |
| `GET` | `/cota/saldo` | Saldo cota semanal (6h, máx 2 ativas) | Autenticado |
| `GET/POST` | `/prioridades/atual` (`/calcular`) | Prioridade rotativa semanal por curso | Público/Admin |
| `GET` | `/avisos/afectados` | Avisos por cancelamentos/bloqueios | Autenticado |
| `GET` | `/relatorios/uso` | **Relatório uso espaços** (agregado, gráficos) | Admin |

**Padrão resposta:**
```json
{ "sucesso": true, "dados": {...} }
{ "sucesso": false, "erro": { "codigo": "...", "mensagem": "..." } }
```

---

## Testes

| Camada | Framework | Testes | Status |
|---|---|---|---|
| **Backend** | `node --test` (nativo) | 89 | ✅ 100% passing |
| **Frontend** | Vitest + React Testing Library | 55 | ✅ 100% passing |
| **Total** | | **144** | **✅ All passing** |

```bash
# Backend
cd src/backend && npm test

# Frontend
cd src/frontend && npm test
```

**Destaques:**
- Concorrência: 8 requisições paralelas mesmo slot → 1 confirma, 0 deadlock
- Transação atômica: falha auditoria → ROLLBACK, status preservado
- Integração completa: login → reserva → cancelamento → relatório → histórico

---

## Documentação Entregue

| Área | Arquivos |
|---|---|
| **Requisitos** | 15 RNs, HUs alta/média/baixa, Glossário, CU T10 completo |
| **Arquitetura** | ADR-001, 73 RNFs (desempenho, segurança, escalabilidade, usabilidade, operabilidade) |
| **QA** | Plano 28 cenários aceitação (TA-01..28), Revisão consistência (matrizes + 8 ICs) |
| **Entrega** | Relatório final MVP (métricas, dívidas v1.1, lições aprendidas) |
| **Apresentação** | Roteiro 15min + demo 5min passo a passo, slides, checklist, Q&A |

---

## Fluxo de Trabalho

Consulte [`CONTRIBUTING.md`](CONTRIBUTING.md):
1. Cada tarefa em branch dedicada (`feature/<tarefa>`)
2. Nenhum commit direto em `main`
3. PR passa por testes (144) + aprovação antes do merge

---

## Dívidas Técnicas Conhecidas (v1.1+)

| Item | Prioridade |
|---|---|
| Refresh token + rotação JWT | Alta |
| Rate limiting (`express-rate-limit`) | Alta |
| Prometheus/Grafana observabilidade | Média |
| GitHub Actions CI/CD | Alta |
| Notificações tempo real (SSE/WS) | Média |
| Particionamento `reservas` (`pg_partman`) | Baixa |
| E2E Playwright + WCAG 2.1 AA | Média |

---

## Integrantes

- César Eduardo Paredes Torres
- Jordan Rivaldo Correa García
- Tommy Rodriguez Zavaleta
- Grunner Sánchez Morales
- Fabricio Rodriguez Benitez
- Ryan Alessandro Lazaro Urtecho

---

## Licença

Projeto acadêmico — Engenharia de Software II (UFOP, 2026/2).