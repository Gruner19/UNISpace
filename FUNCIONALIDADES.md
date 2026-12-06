# UNISpace — Catálogo de Funcionalidades

> **Estado atual:** Sprint 4 em curso · `main` @ `36abe1f` (06/12/2026)  
> **Frontend:** React 18 + Vite · **Backend:** Node/Express (in-memory) · **Tests:** Backend 78/78 ✅ · Frontend 55/55 ✅

---

## 📋 Resumo por Módulo

| Módulo | Implementado | Pendente | % |
|--------|--------------|-----------|---|
| **Autenticação** | 5/5 | 0 | 100% |
| **Espaços (CRUD Admin)** | 5/5 | 0 | 100% |
| **Disponibilidade / Agenda** | 4/4 | 0 | 100% |
| **Reservas (flujo completo)** | 4/5 | 1 | 80% |
| **Cota & Prioridade Rotativa** | 3/3 | 0 | 100% |
| **Bloqueios / Manutenção (Admin)** | 4/4 | 0 | **100% ← NOVO** |
| **Aprovação Especial (Admin)** | 3/3 | 0 | **100% ← NOVO** |
| **Histórico / Reportes** | 0/3 | 3 | 0% |
| **Navegación & Layout** | 5/5 | 0 | 100% |
| **Perfil / Notificações / Ajuda** | 3/3 | 0 | 100% |

---

## ✅ YA IMPLEMENTADO

### P0 — Fundamentos técnicos
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| P0.1 | ADR de stack (Node/React/PostgreSQL) | — | ✅ `docs/arquitetura/adr-001-stack.md` | — |
| P0.2 | Estructura `src/` + entorno local | ✅ Vite + React | ✅ Express + `--watch` | — |
| P0.3 | CI (GitHub Actions) | ✅ lint + test | ✅ lint + test | ✅ |
| P0.4 | Modelo relacional + migrações SQL | — | ✅ `src/database/migracoes/` | — |
| P0.5 | Valores [a definir] decididos | ✅ | ✅ | — |

### P1 — Acesso e cadastro de espaços
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| P1.1 | **Login** (email institucional + senha) | ✅ `LoginPage` + `LoginForm` + validação domínio | ✅ `POST /api/v1/auth/login` JWT | 12/12 |
| P1.1 | **Registro** de usuário | ✅ `RegisterPage` + `RegisterForm` | ✅ `POST /api/v1/auth/registrar` | 8/8 |
| P1.2 | **CRUD Espaços** (Admin) | ✅ `AdminEspacosPage` (listar, criar, editar, toggle ativo) | ✅ `POST/GET/PUT /api/v1/espacos` + middleware `exigeAdmin` | 14/14 |
| P1.3 | **Tela de Login** (UI) | ✅ `LoginPage` com `WaterRippleEffect`, `FormField`, `AlertErro` | — | 6/6 |
| P1.4 | **Painel Admin Espaços** (UI) | ✅ `AdminEspacosPage` + `MainLayout` nav | — | — |
| — | **Navegação principal** (`MainLayout`) | ✅ Header sticky com `NavLink`s por perfil (ALUNO / ADMINISTRADOR) | — | — |
| — | **Rotas protegidas** (`RutaProtegida` + `LayoutProtegido` + `<Outlet />`) | ✅ `AppRoutes.jsx` reescrito | — | — |

### P2 — Equidade: cota e prioridade rotativa
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| P2.1 | **API Cota semanal** `GET /api/v1/cota/saldo` | — | ✅ Espelha `listarReservasContabilizadasPorUsuario` (inclui `CANCELADA_USUARIO`) | 9/9 |
| P2.2 | **API Prioridade rotativa** `GET /api/v1/prioridades/atual` + `POST /calcular` | — | ✅ Semanal, rotação por curso | 7/7 |
| P2.2 | Regras de negócio centralizadas | — | ✅ `src/backend/src/config/regrasNegocio.js` | — |

### T5 — CU Consultar disponibilidade
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T5.1 | **Endpoint disponibilidade** `GET /api/v1/espacos/disponibilidade` | — | ✅ Filtros: `data`, `horaInicio`, `horaFim`, `tipo`, `capacidade` | 10/10 |
| T5.2 | **UI Agenda com filtros** | ✅ `AgendaPage` — data, tipo, capacidade, turno; cards de espaços com status LIVRE/OCUPADO/BLOQUEADO | — | 8/8 |

### T6 — CU Reservar ambiente
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T6.1 | Restrição anti-sobreposição (BD) | — | ✅ Migration `003_reservas.sql` + trigger | 6/6 |
| T6.2 | **API Criar reserva atômica** `POST /api/v1/reservas` | — | ✅ Transação + validação cota/prioridade/bloqueio | 11/11 |
| T6.3 | **UI Fluxo de reserva** | 🔄 **Parcial** — `AgendaPage` mostra cards mas **falta botão "Reservar" + modal de confirmação** | — | — |
| T6.4 | Testes de concorrência | — | 🔄 **Pendente** (issue #38 aberta) | — |

### T7 — CU Cancelar reserva
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T7.1 | **API Cancelar reserva** `PUT /api/v1/reservas/:id/cancelar` | — | ✅ Regra 2h + `CANCELADA_USUARIO` vs `CANCELADA_BLOQUEIO` | 14/14 |
| T7.2 | **UI "Minhas reservas"** | ✅ `MinhasReservas` — lista + botão cancelar com modal confirmação + atualização | ✅ `GET /api/v1/reservas` (próprio usuário) | 9/9 |
| T7.3 | **API Histórico de reservas** | — | 🔄 **Pendente** (issue #41 aberta) | — |

### T8 — CU Marcar ambiente em manutenção  ✅ **CONCLUÍDO**
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T8.1 | **API Bloqueios** `POST/GET/PUT/DELETE /api/v1/bloqueios` | — | ✅ `horario_inicio/fim` NOT NULL; default 07:00–22:00; cancelamento em cascata | 16/16 |
| T8.2 | **UI Admin Bloqueios** | ✅ **Integrado em `AdminEspacosPage`** — aba "Manutenção": criar/editar/remover bloqueios, listar ativos/futuros, badge de manutenção ativa nos cards | ✅ `bloqueioService.js` (listar, criar, atualizar, remover) | 7/7 novos |
| T8.3 | **API Avisos a afetados** `GET /api/v1/avisos/afectados` | — | ✅ Lista usuários com reservas canceladas por bloqueio | 8/8 |

### T9 — CU Aprovar reserva especial  ✅ **CONCLUÍDO**
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T9.1 | **API Aprovação** `POST /api/v1/reservas/:id/aprovar|rejeitar` | — | ✅ Apenas ADMINISTRADOR | 6/6 |
| T9.2 | **UI Fila de aprovação** | ✅ **`AdminAprovacoesPage`** (`/admin/aprovacoes`) — tabela reservas `PENDENTE_APROVACAO` com stats (total, hoje, esta semana, >1 sem), modal rejeição com motivo, feedback toast, atualização imediata | ✅ `aprovacaoService.js` (listar, aprovar, rejeitar) | 9/9 novos |

### T10 — CU Gerar relatório de uso
| ID | Funcionalidade | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T10.1 | **API Relatório** `GET /api/v1/relatorios/uso` | — | 🔄 **Pendente** (issue #47 aberta) | — |
| T10.2 | **UI Relatório com filtros** | 🔄 **Pendente** (issue #48 aberta) | — | — |

### Páginas auxiliares (100% implementadas)
| Página | Rota | Descrição |
|--------|------|-----------|
| `PerfilUsuarioAvanzado` | `/perfil/avancado` | Editar nome, telefone, senha |
| `ConfiguracaoNotificacoes` | `/notificacoes` | Preferências (UI apenas; backend PUT inexistente) |
| `HelpGuiaSistema` | `/help/guia` | Guia de uso + FAQ |
| `RegisterPage` | `/registrar` | Cadastro de novo usuário |
| `AdminAprovacoesPage` | `/admin/aprovacoes` | **NOVA** — Fila de aprovação de reservas especiais |

### Rotas ativas (Frontend)
| Rota | Página | Perfil |
|------|--------|--------|
| `/` | → redirect `/agenda` | — |
| `/login` | `LoginPage` | Pública |
| `/registrar` | `RegisterPage` | Pública |
| `/agenda` | `AgendaPage` | Autenticado |
| `/minhas-reservas` | `MinhasReservas` | Autenticado |
| `/admin/espacos` | `AdminEspacosPage` | **ADMIN** |
| `/admin/aprovacoes` | `AdminAprovacoesPage` | **ADMIN** |
| `/perfil/avancado` | `PerfilUsuarioAvanzado` | Autenticado |
| `/notificacoes` | `ConfiguracaoNotificacoes` | Autenticado |
| `/help/guia` | `HelpGuiaSistema` | Autenticado |

### Componentes reutilizáveis
| Componente | Arquivo | Uso |
|------------|---------|-----|
| `MainLayout` | `components/layout/MainLayout.jsx` | Header + nav + logout (todas rotas autenticadas) |
| `RutaProtegida` | `routes/RutaProtegida.jsx` | Redirect a `/login` se sem token |
| `LayoutProtegido` | `routes/AppRoutes.jsx` | Compõe `RutaProtegida` + `MainLayout` + `<Outlet />` |
| `WaterRippleEffect` | `components/common/WaterRippleEffect.jsx` | Background animado login |
| `FormField` | `components/common/FormField.jsx` | Input com ícone, toggle senha, validação visual |
| `AlertErro` | `components/common/AlertErro.jsx` | Toast de erro padronizado |
| `LoginForm` | `features/auth/LoginForm.jsx` | Formulário de login completo |
| `RegisterForm` | `features/auth/RegisterForm.jsx` | Formulário de registro completo |

### Serviços frontend
| Serviço | Funções exportadas |
|---------|-------------------|
| `authService` | `login`, `registrar`, `logout`, `persistirSessao`, `recuperarSessao`, `tokenValido`, `validarEmailInstitucional`, `validarSenha` |
| `availabilityService` | `buscarDisponibilidade`, `getDisponibilidadeEspaco` |
| `reservationService` | `getMinhasReservas`, `cancelarReserva` |
| `aprovacaoService` | **NOVO** `listarReservasPendentes`, `aprovarReservaPendente`, `rejeitarReservaPendente`, `resetarFilaSimulada` |
| `bloqueioService` | **NOVO** `listarBloqueios`, `criarBloqueio`, `atualizarBloqueio`, `removerBloqueio`, `resetarBloqueiosSimulados` |

---

## 🔴 FALTANDO IMPLEMENTAR (Frontend em destaque)

### Prioridade Alta — Fluxo principal de reserva
| Issue | Funcionalidade | Detalhes |
|-------|----------------|----------|
| #37 (T6.3) | **Botão "Reservar" + Modal em AgendaPage** | `AgendaPage` lista espaços mas não tem ação de reservar. Precisa: botão por card → modal com confirmação data/hora → `POST /api/v1/reservas` via `reservationService.criarReserva()` (ainda não existe) |
| #41 (T7.3) | **Histórico de reservas (UI)** | Nova página `/historico` listando `GET /api/v1/reservas/historico` (backend pendente #41) |

### Prioridade Média — Reportes
| Issue | Funcionalidade | Detalhes |
|-------|----------------|----------|
| #47 (T10.1) | **API Relatório** `GET /api/v1/relatorios/uso` | Filtros: período, tipo, espaço, usuário; métricas: ocupação, cota, prioridade |
| #48 (T10.2) | **UI Relatório com filtros** | Página `/relatorios`: filtros + tabela/gráfico exportável |

### Prioridade Baixa / Melhorias
| Item | Detalhes |
|------|----------|
| **Criar reserva no service** | `reservationService.criarReserva(dados)` — falta implementar chamada `POST /api/v1/reservas` |
| **Notificações backend** | `PUT /api/v1/usuarios/notificacoes` — `ConfiguracaoNotificacoes` já tem UI mas backend inexistente |
| **Refresh token / expiração** | `authService.tokenValido` só verifica expiração; sem refresh automático |
| **Testes E2E** | Cypress/Playwright para fluxos críticos (login → agenda → reserva → cancelar) |
| **Acessibilidade (a11y)** | Audit completo: labels, focus, ARIA, contraste |
| **PWA / Offline** | Service worker + cache de agenda |
| **Internacionalização (i18n)** | pt-BR / en / es |

---

## 🔧 DETALHES TÉCNICOS POR ARQUIVO (Frontend)

### Páginas (`src/frontend/src/pages/`)
| Arquivo | Status | Observações |
|---------|--------|-------------|
| `LoginPage.jsx` | ✅ Completo | Usa `LoginForm` + `WaterRippleEffect` |
| `RegisterPage.jsx` | ✅ Completo | Usa `RegisterForm` + `WaterRippleEffect` |
| `AgendaPage.jsx` | 🔄 **Falta botão Reservar** | Filtros OK, cards OK, `buscarDisponibilidade` OK |
| `MinhasReservas.jsx` | ✅ Completo | Lista + cancelar com modal + `getMinhasReservas`/`cancelarReserva` |
| `AdminEspacosPage.jsx` | ✅ **Completo + Bloqueios** | CRUD espaços + **T8: criar/editar/remover bloqueios de manutenção** |
| `AdminAprovacoesPage.jsx` | ✅ **NOVO - Completo** | Fila `PENDENTE_APROVACAO` + stats + aprovar/rejeitar com motivo |
| `PerfilUsuarioAvanzado.jsx` | ✅ Completo | Edita nome, telefone, senha (UI only) |
| `ConfiguracaoNotificacoes.jsx` | ✅ UI only | Backend PUT inexistente |
| `HelpGuiaSistema.jsx` | ✅ Completo | Estático |

### Rotas (`src/frontend/src/routes/`)
| Arquivo | Status |
|---------|--------|
| `AppRoutes.jsx` | ✅ `LayoutProtegido` + `<Outlet />` + rotas `/admin/aprovacoes` |
| `RutaProtegida.jsx` | ✅ Redirect a `/login` |

### Contexto (`src/frontend/src/context/`)
| Arquivo | Status |
|---------|--------|
| `AuthContext.jsx` | ✅ `AuthProvider` + `useAuth()` (token, usuário, login, logout) |

### Componentes (`src/frontend/src/components/`)
| Arquivo | Status |
|---------|--------|
| `layout/MainLayout.jsx` | ✅ Header + nav por perfil + **links admin: Espaços + Aprovações** + logout |
| `common/WaterRippleEffect.jsx` | ✅ Canvas animado |
| `common/FormField.jsx` | ✅ Input acessível |
| `common/AlertErro.jsx` | ✅ Toast erro |

### Features (`src/frontend/src/features/auth/`)
| Arquivo | Status |
|---------|--------|
| `LoginForm.jsx` | ✅ Validação + submit + redirect |
| `RegisterForm.jsx` | ✅ Validação + submit + redirect |

### Serviços (`src/frontend/src/services/`)
| Arquivo | Status | Funções faltando |
|---------|--------|------------------|
| `authService.js` | ✅ Completo | — |
| `availabilityService.js` | ✅ Completo | — |
| `reservationService.js` | 🔄 Parcial | `criarReserva(dados)` |
| `aprovacaoService.js` | ✅ **NOVO - Completo** | — |
| `bloqueioService.js` | ✅ **NOVO - Completo** | — |

---

## 🎯 PRÓXIMOS PASSOS SUGERIDOS

1. **T6.3 (issue #37)** — Implementar `reservationService.criarReserva()` + botão "Reservar" + modal em `AgendaPage`  *(último gap do fluxo aluno)*
2. **T7.3 (issue #41)** — Backend histórico + página `/historico` frontend
3. **T10.1/10.2 (issues #47/#48)** — API + UI de relatórios
4. **Notificações backend** — `PUT /api/v1/usuarios/notificacoes` para `ConfiguracaoNotificacoes` funcionar
5. **Testes de concorrência (issue #38)** — Backend T6.4
6. **Testes de aceitação (P3.1 #60)** — Executar plano `docs/testes/plano-aceitacao.md`
7. **Release v1.0 (P3.2 #61)** — Capturas, README final, tag `v1.0`

---

## 📊 MÉTRICAS ATUAIS

| Métrica | Valor |
|---------|-------|
| **Issues fechadas** | 44/72 (61%) |
| **Issues abertas** | 28 |
| **Backend tests** | 78/78 ✅ |
| **Frontend tests** | 55/55 ✅ |
| **Build frontend** | ✅ ~217 kB JS gzipped |
| **Cobertura rotas autenticadas** | 8/8 páginas |
| **Páginas admin** | 2/2 (Espaços + Aprovações) |
| **Componentes reutilizáveis** | 8 |
| **Serviços frontend** | 5 |

---

*Documento atualizado em 06/12/2026 a partir do estado `main` @ `36abe1f` (pós-merge dos colegas)*