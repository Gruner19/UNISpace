# UNISpace — Catálogo de Funcionalidades

> **Estado actual:** Sprint 4 en curso · `main` @ `62a67a5` (dic 2026)  
> **Frontend:** React 18 + Vite · **Backend:** Node/Express (in-memory) · **Tests:** Backend 77/77 ✅ · Frontend 48/48 ✅

---

## 📋 Resumen por Módulo

| Módulo | Implementado | Pendiente | % |
|--------|--------------|-----------|---|
| **Autenticación** | 5/5 | 0 | 100% |
| **Espacios (CRUD Admin)** | 5/5 | 0 | 100% |
| **Disponibilidad / Agenda** | 4/4 | 0 | 100% |
| **Reservas (flujo completo)** | 3/5 | 2 | 60% |
| **Cota & Prioridad Rotativa** | 3/3 | 0 | 100% |
| **Bloqueos (Admin)** | 2/4 | 2 | 50% |
| **Aprobación Especial** | 1/3 | 2 | 33% |
| **Historial / Reportes** | 0/3 | 3 | 0% |
| **Navegación & Layout** | 5/5 | 0 | 100% |
| **Perfil / Notificaciones / Ayuda** | 3/3 | 0 | 100% |

---

## ✅ YA IMPLEMENTADO

### P0 — Fundamentos técnicos
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| P0.1 | ADR de stack (Node/React/PostgreSQL) | — | ✅ `docs/arquitetura/adr-001-stack.md` | — |
| P0.2 | Estructura `src/` + entorno local | ✅ Vite + React | ✅ Express + `--watch` | — |
| P0.3 | CI (GitHub Actions) | ✅ lint + test | ✅ lint + test | ✅ |
| P0.4 | Modelo relacional + migraciones SQL | — | ✅ `src/database/migracoes/` | — |
| P0.5 | Valores [a definir] decididos | ✅ | ✅ | — |

### P1 — Acesso e cadastro de espaços
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| P1.1 | **Login** (email institucional + senha) | ✅ `LoginPage` + `LoginForm` + validação domínio | ✅ `POST /api/v1/auth/login` JWT | 12/12 |
| P1.1 | **Registro** de usuário | ✅ `RegisterPage` + `RegisterForm` | ✅ `POST /api/v1/auth/registrar` | 8/8 |
| P1.2 | **CRUD Espaços** (Admin) | ✅ `AdminEspacosPage` (listar, criar, editar, toggle ativo) | ✅ `POST/GET/PUT /api/v1/espacos` + middleware `exigeAdmin` | 14/14 |
| P1.3 | **Tela de Login** (UI) | ✅ `LoginPage` com `WaterRippleEffect`, `FormField`, `AlertErro` | — | 6/6 |
| P1.4 | **Painel Admin Espaços** (UI) | ✅ `AdminEspacosPage` + `MainLayout` nav | — | — |
| — | **Navegación principal** (`MainLayout`) | ✅ Header sticky com `NavLink`s por perfil (ALUNO / ADMINISTRADOR) | — | — |
| — | **Rotas protegidas** (`RutaProtegida` + `LayoutProtegido` + `<Outlet />`) | ✅ `AppRoutes.jsx` reescrito | — | — |

### P2 — Equidade: cota e prioridade rotativa
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| P2.1 | **API Cota semanal** `GET /api/v1/cota/saldo` | — | ✅ Espelha `listarReservasContabilizadasPorUsuario` (inclui `CANCELADA_USUARIO`) | 9/9 |
| P2.2 | **API Prioridade rotativa** `GET /api/v1/prioridades/atual` + `POST /calcular` | — | ✅ Semanal, rotação por curso | 7/7 |
| P2.2 | Regras de negócio centralizadas | — | ✅ `src/backend/src/config/regrasNegocio.js` | — |

### T5 — CU Consultar disponibilidade
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T5.1 | **Endpoint disponibilidade** `GET /api/v1/espacos/disponibilidade` | — | ✅ Filtros: `data`, `horaInicio`, `horaFim`, `tipo`, `capacidade` | 10/10 |
| T5.2 | **UI Agenda com filtros** | ✅ `AgendaPage` — data, tipo, capacidade, turno; cards de espaços com status LIVRE/OCUPADO/BLOQUEADO | — | 8/8 |

### T6 — CU Reservar ambiente
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T6.1 | Restrição anti-sobreposição (BD) | — | ✅ Migration `003_reservas.sql` + trigger | 6/6 |
| T6.2 | **API Criar reserva atômica** `POST /api/v1/reservas` | — | ✅ Transação + validação cota/prioridade/bloqueio | 11/11 |
| T6.3 | **UI Fluxo de reserva** | 🔄 **Parcial** — `AgendaPage` mostra cards mas **falta botão "Reservar" + modal de confirmação** | — | — |
| T6.4 | Testes de concorrência | — | 🔄 **Pendente** (issue #38 aberta) | — |

### T7 — CU Cancelar reserva
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T7.1 | **API Cancelar reserva** `PUT /api/v1/reservas/:id/cancelar` | — | ✅ Regra 2h + `CANCELADA_USUARIO` vs `CANCELADA_BLOQUEIO` | 14/14 |
| T7.2 | **UI "Minhas reservas"** | ✅ `MinhasReservas` — lista + botão cancelar com modal confirmação + atualização | ✅ `GET /api/v1/reservas` (próprio usuário) | 9/9 |
| T7.3 | **API Histórico de reservas** | — | 🔄 **Pendente** (issue #41 aberta) | — |

### T8 — CU Marcar ambiente em manutenção
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T8.1 | **API Bloqueios** `POST/GET/DELETE /api/v1/bloqueios` | — | ✅ `horario_inicio/fim` NOT NULL; default 07:00–22:00; cancelamento em cascata | 16/16 |
| T8.2 | **UI Admin Bloqueios** | 🔄 **Pendente** (issue #43 aberta) | — | — |
| T8.3 | **API Avisos a afetados** `GET /api/v1/avisos/afectados` | — | ✅ Lista usuários com reservas canceladas por bloqueio | 8/8 |

### T9 — CU Aprovar reserva especial
| ID | Funcionalidad | Frontend | Backend | Tests |
|----|---------------|----------|---------|-------|
| T9.1 | **API Aprovação** `POST /api/v1/reservas/:id/aprovar|rejeitar` | — | ✅ Apenas ADMINISTRADOR | 6/6 |
| T9.2 | **UI Fila de aprovação** | 🔄 **Pendente** (issue #46 aberta) | — | — |

### T10 — CU Gerar relatório de uso
| ID | Funcionalidad | Frontend | Backend | Tests |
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

---

## 🔴 FALTANDO IMPLEMENTAR (Frontend em destaque)

### Prioridade Alta — Fluxo principal de reserva
| Issue | Funcionalidade | Detalhes |
|-------|----------------|----------|
| #37 (T6.3) | **Botão "Reservar" + Modal em AgendaPage** | `AgendaPage` lista espaços mas não tem ação de reservar. Precisa: botão por card → modal com confirmação data/hora → `POST /api/v1/reservas` via `reservationService.criarReserva()` (ainda não existe) |
| #40 (T7.2) | **Minhas Reservas — já OK** | ✅ Implementado e testado |
| #41 (T7.3) | **Histórico de reservas (UI)** | Nova página `/historico` listando `GET /api/v1/reservas/historico` (backend pendente #41) |

### Prioridade Média — Admin avançado
| Issue | Funcionalidade | Detalhes |
|-------|----------------|----------|
| #43 (T8.2) | **UI Admin Bloqueios** | Página `/admin/bloqueios`: formulário criar (data, hora, motivo) + listagem ativos/futuros + cancelar. Usa `POST/GET/DELETE /api/v1/bloqueios` |
| #46 (T9.2) | **UI Fila de aprovação** | Página `/admin/aprovacoes`: tabela reservas `PENDENTE_APROVACAO` + botões Aprovar/Rejeitar → `POST /api/v1/reservas/:id/aprovar|rejeitar` |
| #48 (T10.2) | **UI Relatório com filtros** | Página `/relatorios`: filtros período/tipo/espaço + tabela/gráfico. Usa `GET /api/v1/relatorios/uso` (backend #47) |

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
| `AdminEspacosPage.jsx` | ✅ Completo | CRUD espaços (criar/editar/toggle) |
| `PerfilUsuarioAvanzado.jsx` | ✅ Completo | Edita nome, telefone, senha (UI only) |
| `ConfiguracaoNotificacoes.jsx` | ✅ UI only | Backend PUT inexistente |
| `HelpGuiaSistema.jsx` | ✅ Completo | Estático |

### Rotas (`src/frontend/src/routes/`)
| Arquivo | Status |
|---------|--------|
| `AppRoutes.jsx` | ✅ Reescrito com `LayoutProtegido` + `<Outlet />` (fix tela azul) |
| `RutaProtegida.jsx` | ✅ Redirect a `/login` |

### Contexto (`src/frontend/src/context/`)
| Arquivo | Status |
|---------|--------|
| `AuthContext.jsx` | ✅ `AuthProvider` + `useAuth()` (token, usuário, login, logout) |

### Componentes (`src/frontend/src/components/`)
| Arquivo | Status |
|---------|--------|
| `layout/MainLayout.jsx` | ✅ Header + nav por perfil + logout |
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

---

## 🎯 PRÓXIMOS PASSOS SUGERIDOS

1. **T6.3 (issue #37)** — Implementar `reservationService.criarReserva()` + botão "Reservar" + modal em `AgendaPage`
2. **T8.2 (issue #43)** — Página `/admin/bloqueios` (UI + integração API existente)
3. **T9.2 (issue #46)** — Página `/admin/aprovacoes` (UI + integração API existente)
4. **T7.3 (issue #41)** — Backend histórico + página `/historico` frontend
5. **T10.1/10.2 (issues #47/#48)** — API + UI de relatórios
6. **Notificações backend** — `PUT /api/v1/usuarios/notificacoes` para `ConfiguracaoNotificacoes` funcionar
7. **Testes de aceitação (P3.1 #60)** — Executar plano `docs/testes/plano-aceitacao.md`
8. **Release v1.0 (P3.2 #61)** — Capturas, README final, tag `v1.0`

---

## 📊 MÉTRICAS ATUAIS

| Métrica | Valor |
|---------|-------|
| **Issues fechadas** | 42/72 (58%) |
| **Issues abertas** | 30 |
| **Backend tests** | 77/77 ✅ |
| **Frontend tests** | 48/48 ✅ |
| **Build frontend** | ✅ 217 kB JS gzipped |
| **Cobertura rotas autenticadas** | 7/7 páginas |
| **Componentes reutilizáveis** | 8 |

---

*Documento gerado em 06/12/2026 a partir do estado `main` @ `62a67a5`*