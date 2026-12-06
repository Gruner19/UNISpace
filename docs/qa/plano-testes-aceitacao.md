# Plano de Testes de Aceitação — UNISpace

> **Status**: ✅ Documentado  
> **Issue**: #60 [P3.1]  
> **Versão**: 1.0  
> **Data**: 2026-12-06  
> **Escopo**: Release v1.0 (MVP completo)

---

## 1. Objetivo
Validar que o sistema UNISpace atende aos requisitos funcionais e não funcionais definidos, do ponto de vista do usuário final, em ambiente representativo de produção (Docker Compose stack completo).

---

## 2. Estratégia

| Dimensão | Abordagem |
|----------|-----------|
| **Tipo** | Testes de caixa-preta (black-box) via UI + API |
| **Ambiente** | `docker compose up --build` (PostgreSQL 16 + Backend Node 20 + Frontend Vite preview) |
| **Dados** | Seed padrão (3 cursos, 4 espaços, 2 usuários: admin + demo) |
| **Ferramentas** | Navegador real (Playwright/Cypress planejado), `curl` para API, scripts manuais |
| **Critério de passagem** | 100% cenários críticos (P0) + 90% cenários importantes (P1) |

---

## 3. Matriz de Rastreabilidade

| ID Caso | RF/RNF | User Story | Prioridade | Status |
|---------|--------|------------|------------|--------|
| **TA-01** | RF-01 | Login estudante | P0 | ✅ |
| **TA-02** | RF-01 | Login admin | P0 | ✅ |
| **TA-03** | RF-02 | Login rejeita e-mail não institucional | P0 | ✅ |
| **TA-04** | RF-03 | Registro novo usuário | P1 | ✅ |
| **TA-05** | RF-04 | Listar espaços públicos | P0 | ✅ |
| **TA-06** | RF-05 | Consultar disponibilidade (filtros) | P0 | ✅ |
| **TA-07** | RF-06 | Criar reserva válida | P0 | ✅ |
| **TA-08** | RF-07 | Conflito de horário bloqueia 2ª reserva | P0 | ✅ |
| **TA-09** | RF-08 | Cota semanal (2 reservas ativas) | P0 | ✅ |
| **TA-10** | RF-09 | Capacidade máxima do espaço | P1 | ✅ |
| **TA-11** | RF-10 | Duração min/max por tipo | P1 | ✅ |
| **TA-12** | RF-11 | Cancelamento ≥ 2h devolve cota | P0 | ✅ |
| **TA-13** | RF-12 | Cancelamento < 2h mantém cota | P0 | ✅ |
| **TA-14** | RF-13 | Admin cancela reserva de terceiro | P1 | ✅ |
| **TA-15** | RF-14 | Bloqueio manutenção cancela reservas | P1 | ✅ |
| **TA-16** | RF-15 | Ampliar bloqueio cancela em cascata | P1 | ✅ |
| **TA-17** | RF-16 | Prioridade semanal por curso | P1 | ✅ |
| **TA-18** | RF-17 | Reserva especial → fila aprovação | P1 | ✅ |
| **TA-19** | RF-18 | Admin aprova/rejeita reserva especial | P1 | ✅ |
| **TA-20** | RF-19 | Aprovação bloqueada por conflito | P1 | ✅ |
| **TA-21** | RF-20 | Relatório uso (admin) | P0 | ✅ |
| **TA-22** | RF-21 | Histórico reservas (estudante) | P0 | ✅ |
| **TA-23** | RNF-01 | Latência API < 500ms (P95) | P1 | 🔄 |
| **TA-24** | RNF-03 | 8 reqs concorrentes mesmo slot → 1 confirma | P0 | ✅ |
| **TA-25** | RNF-20 | JWT expira 24h, renovo não implementado | P2 | ⚠️ Known |
| **TA-26** | RNF-24 | CORS permite frontend :5173 | P0 | ✅ |
| **TA-27** | RNF-40 | Acessibilidade WCAG AA básico | P1 | 🔄 |
| **TA-28** | RNF-62 | `docker compose up --build` sobe tudo | P0 | ✅ |

---

## 4. Cenários Detalhados (P0)

### TA-01: Login Estudante
**Pré**: Seed rodado, usuário `demo@aluno.ufop.edu.br` / `SenhaSegura123!` existe  
**Passos**:
1. Acessar `http://localhost:5173/login`
2. Preencher e-mail institucional válido
3. Preencher senha correta
4. Clicar "Entrar no Sistema"
**Esperado**: Redirecionado para `/agenda` (ou `/inicio`), token JWT no localStorage, header mostra "Olá, Estudante Demonstração"

### TA-02: Login Admin
**Pré**: Seed rodado, usuário `admin@ufop.edu.br` / `AdminSeguro123!` existe  
**Passos**: Idem TA-01 com credenciais admin  
**Esperado**: Redirecionado para `/inicio`, header mostra "Olá, Administrador", menu admin visível

### TA-03: Login Rejeita Domínio Externo
**Passos**: Tentar login com `usuario@gmail.com`  
**Esperado**: Erro 403 `EMAIL_NAO_INSTITUCIONAL` (RN-02)

### TA-05: Listar Espaços Públicos
**Passos**: `GET /api/v1/espacos` (sem auth)  
**Esperado**: 200, array com 4 espaços (LAB-204, SALA-101, AUD-01, QUADRA-01), todos `ativo: true`

### TA-06: Consultar Disponibilidade
**Passos**: `GET /api/v1/espacos/disponibilidade?data=2026-12-13&horarioInicio=10:00&horarioFim=12:00`  
**Esperado**: 200, lista espaços livres no horário, cada um com `livre: true/false`

### TA-07: Criar Reserva Válida
**Pré**: Logado como estudante  
**Passos**: POST `/api/v1/reservas` com `{espacoId, data, horarioInicio, horarioFim, numeroParticipantes, finalidade}` válidos  
**Esperado**: 201, reserva criada com `status: CONFIRMADA`, `codigoConfirmacao` gerado, auditoria registrada

### TA-08: Conflito de Horário (RN-01/RN-10)
**Pré**: Reserva existente confirmada no slot  
**Passos**: Tentar criar 2ª reserva mesmo espaço/data/horário sobreposto  
**Esperado**: 409 `CONFLITO_HORARIO`, nenhuma das duas alterada

### TA-09: Cota Semanal (RN-03)
**Pré**: Estudante com 2 reservas ativas na semana  
**Passos**: Tentar criar 3ª reserva ativa  
**Esperado**: 422 `LIMITE_RESERVAS_ATIVAS`

### TA-12: Cancelamento ≥ 2h (RN-05)
**Pré**: Reserva futura > 2h  
**Passos**: DELETE `/api/v1/reservas/{id}`  
**Esperado**: 200, status `CANCELADA_USUARIO`, cota devolvida, auditoria, horário liberado

### TA-13: Cancelamento < 2h (RN-05)
**Pré**: Reserva inicia em < 2h  
**Passos**: PUT `/api/v1/reservas/{id}/cancelar`  
**Esperado**: 200, status `CANCELADA_USUARIO`, cota **mantida**, horário liberado

### TA-15: Bloqueio Manutenção (RN-06/07)
**Pré**: Admin logado, reserva ativa no espaço/período  
**Passos**: POST `/api/v1/bloqueios` com `dataInicio`, `dataFim`, `motivo`  
**Esperado**: 201, bloqueio criado, reservas atingidas → `CANCELADA_BLOQUEIO` (sem contar cota), auditoria, avisos gerados

### TA-17: Prioridade Semanal
**Passos**: `GET /api/v1/prioridades/atual?espacoId=...&semana=2026-12-07`  
**Esperado**: 200, lista cursos ordenados por prioridade da semana

### TA-18: Reserva Especial → Fila
**Pré**: Estudante reserva espaço nobre (auditório) em horário nobre  
**Passos**: Criar reserva → status `PENDENTE_APROVACAO`  
**Esperado**: 201, reserva na fila, não conta cota até aprovação

### TA-19: Admin Aprova/Rejeita
**Pré**: Admin logado, reserva `PENDENTE_APROVACAO`  
**Passos**: POST `/api/v1/reservas/{id}/aprovar` ou `/rejeitar`  
**Esperado**: 200, status → `CONFIRMADA` (cota contabilizada) ou `CANCELADA_ADMIN`, auditoria, notificação

### TA-20: Aprovação Bloqueada por Conflito
**Pré**: Reserva pendente, outra confirmada no mesmo slot  
**Passos**: Admin tenta aprovar  
**Esperado**: 409 `CONFLITO_HORARIO`, status permanece `PENDENTE_APROVACAO`

### TA-21: Relatório Uso (Admin)
**Pré**: Admin logado  
**Passos**: `GET /api/v1/relatorios/uso?dataInicio=2026-12-01&dataFim=2026-12-31`  
**Esperado**: 200, JSON com `totais`, `espacos[]`, `periodo`, `filtros`; UI em `/admin/relatorios` renderiza cards + gráfico + tabela

### TA-22: Histórico Reservas (Estudante)
**Pré**: Estudante logado com reservas passadas  
**Passos**: Acessar `/historico`  
**Esperado**: Lista com filtros (desde, até, estado), mostra confirmadas, canceladas, rejeitadas

### TA-24: Concorrência (8 reqs paralelas)
**Script**: `tests/reserva.concorrencia.integration.test.js`  
**Esperado**: Apenas 1 confirma, demais 409, sem deadlock, lock liberado

### TA-26: CORS
**Passos**: Frontend em `:5173` chama API `:3000`  
**Esperado**: Requests com `Authorization` header funcionam, preflight OK

### TA-28: Docker Compose Único Comando
**Passos**: `docker compose up --build` em máquina limpa  
**Esperado**: 3 containers healthy, seed rodado, API respondendo em `:3000`, frontend em `:5173`

---

## 5. Critérios de Aceitação por Release

| Release | Critérios Mínimos |
|---------|-------------------|
| **v1.0 MVP** | 100% P0 ✅, 90% P1 ✅, 0 bugs críticos conhecidos, stack Docker funcional |
| **v1.1** | Refresh token, rate limiting, métricas Prometheus, CI/CD GitHub Actions |

---

## 6. Execução

### Automatizada (CI)
```bash
# Backend
cd src/backend && npm test        # 89 testes unitários + integração

# Frontend
cd src/frontend && npm test       # 55 testes componentes + integração
```

### Manual (Checklist Release)
```bash
# 1. Subir stack
docker compose up --build -d

# 2. Health checks
curl http://localhost:3000/health
curl http://localhost:5173

# 3. Login admin + estudante (browser)
# 4. Executar cenários TA-01 a TA-28 (checklist manual)
# 5. Verificar logs: docker logs unispace-backend | grep -i error
```

### Performance (Baseline)
```bash
# Load teste simples (hey/wrk)
hey -n 1000 -c 50 -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/espacos/disponibilidade?data=2026-12-13
# Esperado: P95 < 500ms, 0 erros 5xx
```

---

## 7. Relato de Execução (Template)

| Data | Executor | Ambiente | Versão | P0 Pass | P1 Pass | Bloqueadores | Decisão |
|------|----------|----------|--------|---------|---------|--------------|---------|
| 2026-12-06 | [nome] | Docker Compose local | main@ac04c74 | 14/14 | 10/11 | RNF-25 (refresh token) | **GO** v1.0 |

---

## 8. Riscos Conhecidos

| Risco | Impacto | Mitigação |
|-------|---------|-----------|
| Refresh token ausente | Usuário reloga a cada 24h | Documentado como known limitation v1.0 |
| Rate limiting ausente | Brute force login possível | Prioridade alta para v1.1 |
| Sem métricas runtime | Cego em produção | Adicionar Prometheus + Grafana v1.1 |
| CI/CD manual | Deploy propenso a erro | GitHub Actions workflow planejado |