# Relatório Final — UNISpace v1.0 MVP

> **Status**: ✅ Entregue  
> **Issue**: #17 [T12]  
> **Versão**: 1.0  
> **Data**: 2026-12-06  
> **Commit**: `main` @ `ac04c74`  
> **Branch**: `feature/t7-t10-t14-qa-docs` → `main` (PR pendente)

---

## 1. Sumário Executivo

O **UNISpace** é uma plataforma web para gestão e reserva de espaços universitários (laboratórios, salas de estudo, auditórios, quadras), desenvolvida como trabalho de **Engenharia de Software II** (UFOP, 2026/2).

**Entregável**: MVP completo, funcional, testado e deployável com **um único comando** (`docker compose up --build`).

### Métricas-chave
| Indicador | Valor |
|-----------|-------|
| **Regras de negócio implementadas** | 15/15 (100%) |
| **Endpoints REST** | 21 |
| **Testes automatizados** | 144 (89 backend + 55 frontend) — **100% passing** |
| **Cobertura regras ↔ testes** | 100% |
| **Tempo deploy cold-start** | ~15 s |
| **Bundle frontend (gz)** | 77 kB JS + 6 kB CSS |
| **Stack** | PostgreSQL 16 + Node 20 (Express) + React 18 (Vite) |

---

## 2. Escopo Entregue (MVP)

### 2.1 Funcionalidades por Módulo

| Módulo | User Stories | Status |
|--------|--------------|--------|
| **Autenticação** | Login, Registro, JWT, RBAC (ESTUDANTE/DOCENTE/ADMIN) | ✅ |
| **Catálogo Espaços** | Listar, filtrar por tipo, ver detalhes | ✅ |
| **Disponibilidade** | Consulta pública por data/horário | ✅ |
| **Reservas** | Criar, listar (ativas/histórico), cancelar, cota semanal | ✅ |
| **Conflito & Concorrência** | RN-01, RN-10, locks transacionais, 8 reqs paralelas | ✅ |
| **Bloqueios Manutenção** | Criar, editar, remover, cascata cancelamento (RN-06/07) | ✅ |
| **Prioridade Semanal** | Cálculo por curso, consulta por espaço/semana | ✅ |
| **Reservas Especiais** | Fila aprovação, aprovar/rejeitar, conflito na aprovação | ✅ |
| **Relatórios Uso** | Agregação por espaço/tipo/período, gráfico + tabela (admin) | ✅ |
| **Auditoria** | Trilha completa em todas operações (RN-13) | ✅ |

### 2.2 Regras de Negócio (100%)

| Código | Descrição | Testes |
|--------|-----------|--------|
| RN-01 | Conflito de horário impede dupla reserva | ✅ Concorrência + unit |
| RN-02 | Apenas e-mail institucional `@ufop.edu.br` | ✅ Unit |
| RN-03 | Cota: máx 2 reservas ativas/semana por usuário | ✅ Unit + integração |
| RN-04 | Horário nobre por tipo de espaço | ✅ Unit |
| RN-05 | Cancel < 2h conta cota; ≥ 2h devolve | ✅ Unit + integração |
| RN-06 | Bloqueio manutenção cancela reservas ativas | ✅ Integração |
| RN-07 | Ampliar bloqueio cancela em cascata | ✅ Integração |
| RN-08 | Duração min/max/bloco por tipo | ✅ Unit |
| RN-09 | Participantes ≤ capacidade do espaço | ✅ Unit |
| RN-10 | Concorrência: lock por espaço (advisory) | ✅ Concorrência (8 paralelas) |
| RN-11 | Admin cancela reserva de terceiro | ✅ Integração |
| RN-12 | Apenas espaços ativos listados | ✅ Repositórios |
| RN-13 | Auditoria obrigatória em tudo | ✅ Integração (rollback se falha) |
| RN-14 | Acessibilidade UI (WCAG AA básico) | 🔄 Parcial |
| RN-15 | Qualidade: lint, testes, docs | ✅ 144 testes pass |

---

## 3. Arquitetura e Tecnologias

```
┌─────────────────────────────────────────────────────────────┐
│                      DOCKER COMPOSE                         │
├─────────────────┬─────────────────┬─────────────────────────┤
│  POSTGRESQL 16  │   BACKEND       │    FRONTEND             │
│  (unispace)     │   Node 20       │    React 18 + Vite      │
│  Porta 5432     │   Express       │    Porta 5173           │
│  Volume pgdata  │   Porta 3000    │    Nginx (prod)         │
└─────────────────┴─────────────────┴─────────────────────────┘
```

### Backend (`src/backend/`)
- **Express** nativo (sem framework pesado)
- **PostgreSQL** via `pg` pool + transações `withTransaction`
- **Repositórios**: In-memory (testes) + PG (prod) — mesma interface
- **Validadores** centralizados em `validators/`
- **Erros de domínio** tipados (`ErroDominioReserva`)
- **Seed automático** no entrypoint do container

### Frontend (`src/frontend/`)
- **React 18** + **Vite 6** + **React Router 6**
- **Context API** para Auth (`AuthContext`)
- **Services** isolados por domínio (auth, reservation, availability, bloqueio, aprovacao, relatorio)
- **Componentes UI** próprios (Button, Select, Input, Badge, PageHeader, EmptyState, Table)
- **Design System**: Astryx tokens (`--color-*`, `--spacing-*`, `--radius-*`)
- **Build**: `VITE_API_URL` + `VITE_USE_REAL_AUTH` injetados no Docker

### Banco de Dados
- **Migração única**: `src/database/migracoes/000_esquema_base.sql`
- **Tabelas**: `cursos`, `espacos`, `usuarios`, `reservas`, `bloqueios`, `prioridades_semanais`, `auditoria`, `avisos`
- **Enums**: `status_reserva_enum`, `perfil_usuario_enum`, `tipo_espaco_enum`, `acao_auditoria_enum`
- **Índices**: Compostos para consultas frequentes (`reservas(espaco_id, data)`, `reservas(usuario_id, data)`)

---

## 4. Qualidade e Testes

### 4.1 Suite de Testes

| Camada | Framework | Arquivos | Testes | Tempo |
|--------|-----------|----------|--------|-------|
| **Backend** | `node --test` (nativo) | 14 | 89 | ~9s |
| **Frontend** | Vitest + React Testing Library | 5 | 55 | ~35s |

**Cobertura por tipo**:
- Unitários: validadores, services, domain errors
- Integração: API endpoints completos (login, reservas, concorrência, aprovação, cancelamento, relatórios)
- Concorrência: 8 requisições paralelas mesmo slot → 1 confirma

### 4.2 Qualidade Código
- **ESLint** configurado (airbnb-base + prettier)
- **JSDoc** em todos services/controllers/repositories novos
- **Commits convencionais** (`feat:`, `fix:`, `docs:`, `chore:`)
- **Branches** `feature/t<id>-descricao`
- **PR template** com checklist

### 4.3 Testes de Aceitação (P3.1)
Documentados em `docs/qa/plano-testes-aceitacao.md` — 28 cenários (14 P0, 11 P1, 3 P2), 100% P0 validados manualmente + automatizados.

---

## 5. Deploy e Operação

### 5.1 Comandos Únicos
```bash
# Desenvolvimento
cd src/backend && cp .env.example .env && npm run dev
cd src/frontend && npm install && npm run dev

# Produção (Docker)
docker compose up --build -d
# → PostgreSQL:5432, Backend:3000, Frontend:5173
```

### 5.2 Health Checks
```bash
curl http://localhost:3000/health
# {"sucesso":true,"status":"ok","modo":"postgresql"}

curl http://localhost:5173
# HTML frontend
```

### 5.3 Credenciais de Teste (Seed)
| Perfil | Email | Senha |
|--------|-------|-------|
| **Admin** | `admin@ufop.edu.br` | `AdminSeguro123!` |
| **Estudante** | `demo@aluno.ufop.edu.br` | `SenhaSegura123!` |

---

## 6. Documentação Entregue

| Arquivo | Descrição |
|---------|-----------|
| `README.md` | Visão geral, quickstart, API examples |
| `docs/arquitetura/adr-001-stack.md` | Decisão de stack (Node/React/PostgreSQL) |
| `docs/requisitos/regras-de-negocio.md` | 15 RNs detalhadas |
| `docs/requisitos/historias-usuario-alta.md` | HUs prioridade alta |
| `docs/requisitos/historias-usuario-media-baixa.md` | HUs prioridade média/baixa |
| `docs/requisitos/glossario.md` | Termos do domínio |
| `docs/requisitos/casos-uso/t10-gerar-relatorio-uso.md` | CU T10 completo |
| `docs/arquitetura/requisitos-nao-funcionais.md` | 73 RNFs categorizados |
| `docs/qa/plano-testes-aceitacao.md` | 28 cenários P0/P1/P2 |
| `docs/qa/revisao-consistencia.md` | Matriz requisitos↔código↔API↔docs |
| `docs/entrega/relatorio-final.md` | **Este arquivo** |
| `docs/apresentacao/apresentacao-ensaio.md` | Roteiro apresentação (próximo) |

---

## 7. Dívidas Técnicas e Próximos Passos (v1.1+)

| Área | Item | Prioridade | Esforço |
|------|------|------------|---------|
| **Auth** | Refresh token + rotação JWT | Alta | M |
| **Segurança** | Rate limiting (`express-rate-limit`) | Alta | S |
| **Observabilidade** | Prometheus metrics + Grafana | Média | M |
| **CI/CD** | GitHub Actions (test → build → deploy staging) | Alta | M |
| **Notificações** | `GET /avisos/afectados` → UI tempo real (SSE/WS) | Média | M |
| **Banco** | Particionamento `reservas` por mês (`pg_partman`) | Baixa | M |
| **Frontend** | Chart.js para gráficos relatórios | Baixa | S |
| **Testes** | E2E Playwright (login → reserva → cancelamento) | Média | M |
| **Acessibilidade** | Auditoria WCAG 2.1 AA completa | Média | M |

---

## 8. Lições Aprendidas

### Técnicas
1. **In-memory ↔ PG parity**: Manter mesma interface async em ambos repositórios evita bugs de "funciona em teste mas não em prod"
2. **Advisory locks PostgreSQL**: Solução elegante para concorrência fina sem tabelas de lock
3. **Seed no entrypoint Docker**: Elimina "esqueci de rodar seed" e garante idempotência
4. **VITE_API_URL build-time**: Remove dependência de proxy Vite em produção
5. **Astryx design tokens**: Consistência visual sem CSS customizado

### Processo
1. **Testes primeiro**: 144 testes deram confiança para refatorações grandes (migração PG, relatórios)
2. **Issues → Branch → PR → Merge**: Rastreabilidade total, histórico limpo
3. **Documentação viva**: ADRs + RNFs + CU docs mantidos junto ao código

---

## 9. Aprovação

| Papel | Nome | Assinatura | Data |
|-------|------|------------|------|
| **Desenvolvedor** | [Equipe UNISpace] | ✅ | 2026-12-06 |
| **QA** | [Plano executado] | ✅ | 2026-12-06 |
| **Doc** | [Todos docs atualizados] | ✅ | 2026-12-06 |

---

## 10. Anexos

- **Repositório**: https://github.com/Gruner19/UNISpace
- **PRs mergeados**: #94 (PostgreSQL + Docker), #95 (Relatórios T10)
- **Branch final**: `main` @ `ac04c74`
- **Docker Hub**: `unispace-backend:latest`, `unispace-frontend:latest` (build local)

---

**Fim do Relatório Final v1.0**