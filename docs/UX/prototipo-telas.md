# Issue #15: [T17] Protótipo de Telas e Arquitetura UX — UNISpace

---

## 1. Objetivo e Escopo

Este documento consolida os **protótipos de baixa/média fidelidade (wireframes)**, o **mapa de navegação**, os **fluxos de usuário (*user flows*)** e os **componentes de interface** do sistema **UNISpace**, cobrindo:

1. **Telas Core da v1.0 (exigidas em T17 / Issue #15):**
   - **W01 — Busca de Disponibilidade com Filtros (T5 / HU-02)**
   - **W02 — Formulário de Solicitação de Reserva (T6 / HU-03, HU-04, HU-07)**
   - **W03 — Painel "Minhas Reservas" e Cancelamento (T7 / HU-05, HU-10)**
   - **W04 — Administração de Espaços e Bloqueio em Manutenção (T8 / HU-06, HU-09)**
   - **W05 — Fila de Aprovação de Reservas Especiais (T9.2 / HU-13)**
2. **Telas de Evolução Futura (Roadmap pós-v1.0):**
   - **W06 — Perfil de Usuário Avançado**
   - **W07 — Configuração de Notificações**
   - **W08 — Ayuda / Guia do Sistema**
   - **W09 — Dashboard Analítico de Uso (T10 / HU-12)**
   - **W10 — Check-in por QR Code (US14 / Baixa)**

> **Protótipo Navegável Interativo:** Abra [`docs/UX/prototipo-navegavel.html`](./prototipo-navegavel.html) em qualquer navegador para clicar e navegar entre todos os wireframes interativos.

---

## 2. Mapa de Navegação do Sistema (Mermaid)

```mermaid
flowchart LR
    LOGIN["Login Institucional (T01)"] --> AGENDA["Agenda & Disponibilidade (W01 / T5)"]
    LOGIN --> REG["Registro de Usuário"]
    AGENDA --> RESERVA["Formulário de Reserva (W02 / T6)"]
    RESERVA --> MINHAS["Minhas Reservas & Cancelar (W03 / T7)"]
    AGENDA --> MINHAS
    AGENDA --> PERFIL["Perfil Avançado (W06)"]
    AGENDA --> NOTIF["Notificações (W07)"]
    AGENDA --> AJUDA["Ajuda & Guia (W08)"]
    AGENDA -.->|"Perfil Admin"| ADMIN_ESP["Admin Espaços & Manutenção (W04 / T8)"]
    AGENDA -.->|"Perfil Admin"| ADMIN_APR["Fila de Aprovação (W05 / T9.2)"]
    ADMIN_ESP -.->|"Roadmap"| RELAT["Relatórios de Uso (W09 / T10)"]
```

---

## 3. Tokens de Design System (Paleta Escura UNISpace)

| Token CSS | Valor Hex / RGBA | Uso Semântico |
|---|---|---|
| `--color-bg` | `#111827` | Fundo principal da aplicação |
| `--color-surface` | `#1F2937` | Cards, painéis e modais |
| `--color-surface-subtle` | `#2A3342` | Inputs, superfícies secundárias |
| `--color-border` | `#374151` | Bordas e divisores sutis |
| `--color-success` | `#34D399` | Slots livres, reservas confirmadas, aprovações |
| `--color-warning` | `#FBBF24` | Bloqueios de manutenção, pendências de aprovação |
| `--color-danger` | `#EF4444` | Slots ocupados, cancelamentos, rejeições |

---

## 4. Wireframes das Telas Core (v1.0)

### W01 — Busca de Disponibilidade com Filtros (T5 / HU-02, HU-08)
```text
+------------------------------------------------------------------------------+
| 🏛️ UNISpace | [Agenda] [Minhas Reservas] [Perfil] [Notif.] [Ajuda] | [Sair]  |
+------------------------------------------------------------------------------+
| ⭐ Prioridade Rotativa da Semana: Eng. de Computação (Janela 24h ativa)      |
| 🕒 Sua Cota Semanal: 4.0h disponíveis de 6.0h · 1/2 reservas ativas          |
+------------------------------------------------------------------------------+
| FILTROS:                                                                     |
| Data: [2026-12-10]  Tipo: [Todos v]  Capacidade mín.: [15]  Turno: [Tarde v] |
|                                                    [🔍 Filtrar] [Limpar]     |
+------------------------------------------------------------------------------+
| Laboratório de Engenharia de Software (LAB-204 · 30 lugares · ICEB III)      |
| [08:00-10:00 🔒 Manutenção] [10:00-12:00 🟢 Livre] [14:00-16:00 🔴 Ocupado] |
| [16:00-18:00 🟢 Livre]      [18:00-20:00 🟢 Livre (Horário Nobre)]          |
+------------------------------------------------------------------------------+
| Sala de Estudo da Biblioteca (SALA-101 · 12 lugares · Biblioteca Central)    |
| [08:00-10:00 🟢 Livre]      [10:00-12:00 🟢 Livre] [14:00-16:00 🟢 Livre]   |
+------------------------------------------------------------------------------+
```

### W02 — Formulário de Solicitação de Reserva (T6 / HU-03, HU-04, HU-07)
```text
+------------------------------------------------------------------------------+
| ← Voltar para Agenda   |  Nova Reserva — Laboratório LAB-204                 |
+------------------------------------------------------------------------------+
| Espaço selecionado : Laboratório de Engenharia de Software (Cap. máx: 30)    |
| Data               : [ 2026-12-10 ]                                          |
| Horário Início     : [ 16:00 ]       Horário Fim : [ 18:00 ]  (Duração: 2h)  |
| Nº Participantes   : [ 12 ]          (RN-09: máx. 30 pessoas)                |
| Finalidade         : [ Estudo em grupo para apresentação de ESII           ] |
|                                                                              |
| ┌─ Resumo de Equidade (RN-03 / RN-08) ─────────────────────────────────────┐ |
| │ • Duração válida (Laboratório: 30 min a 3h, blocos de 30 min)        ✓   │ |
| │ • Cota após esta reserva: 2.0h restantes esta semana (2/2 ativas)    ✓   │ |
| └──────────────────────────────────────────────────────────────────────────┘ |
|                                                                              |
|                       [ Cancelar ]   [ ✓ Confirmar Reserva Atômica ]         |
+------------------------------------------------------------------------------+
```

### W03 — Painel "Minhas Reservas" e Cancelamento (T7 / HU-05, HU-10)
```text
+------------------------------------------------------------------------------+
| 📋 Minhas Reservas                                                           |
+------------------------------------------------------------------------------+
| [ Reservas Ativas (2) ]   [ Histórico de Uso (5) ]                           |
+------------------------------------------------------------------------------+
| Laboratório LAB-204                                  [ 🟢 CONFIRMADA ]       |
| 📅 2026-12-10 · 🕒 16:00 às 18:00 · 🔑 Código: RES-8F3A21                    |
| Finalidade: Estudo em grupo para apresentação de ESII                        |
| ℹ️ Cancelamento sem penalidade permitido até 2h antes do início (RN-05).     |
|                                              [ ✕ Cancelar Reserva ]          |
+------------------------------------------------------------------------------+
| Modal de Confirmação:                                                        |
| "Deseja cancelar RES-8F3A21? O horário será liberado imediatamente."         |
| Motivo (opcional): [ __________________________________ ]                    |
|                               [ Manter Reserva ] [ Confirmar Cancelamento ]  |
+------------------------------------------------------------------------------+
```

### W04 — Administração de Espaços e Bloqueio em Manutenção (T8 / HU-06, HU-09)
```text
+------------------------------------------------------------------------------+
| ⚙️ Painel Administrativo — Espaços e Bloqueios de Manutenção                 |
+------------------------------------------------------------------------------+
| + Cadastrar Novo Espaço: [Nome] [Tipo v] [Capacidade] [+ Adicionar]          |
+------------------------------------------------------------------------------+
| Espaços Cadastrados:                                                         |
| • Laboratório LAB-204 (Ativo) [🛠️ Em Manutenção]                             |
|                               [🛠️ Manutenção] [Desativar] [Desativar RN-12]  |
| • Auditório Principal (Ativo)                                                |
|                               [🛠️ Manutenção] [Desativar] [Desativar RN-12]  |
+------------------------------------------------------------------------------+
| 🛠️ Bloqueios de Manutenção Ativos (RN-06 / RN-07):                           |
| • Laboratório LAB-204 · 2026-12-10 · 08:00–12:00                             |
|   Motivo: Manutenção preventiva de rede elétrica                             |
|   ⚠️ Reservas conflitantes canceladas e notificadas automaticamente.         |
|                                        [Editar Bloqueio] [Liberar Espaço]    |
+------------------------------------------------------------------------------+
```

### W05 — Fila de Aprovação de Reservas Especiais (T9.2 / HU-13)
```text
+------------------------------------------------------------------------------+
| ✅ Fila de Aprovação de Reservas Especiais                [🔄 Atualizar]     |
+------------------------------------------------------------------------------+
| [ Pendentes: 3 ]      [ Aprovadas na sessão: 0 ]    [ Rejeitadas: 0 ]        |
+------------------------------------------------------------------------------+
| Auditório Principal                               [ 🟡 PENDENTE_APROVACAO ]  |
| Código: RES-ESP01 · Solicitante: Prof.ª Ana Beatriz (ana.silva@ufop.edu.br)  |
| 📅 2026-12-12 · 🕒 18:00 às 21:00 · 👥 85 participantes                      |
| Finalidade: Seminário aberto do Grupo de Pesquisa em IA                      |
|                      [ ✓ Aprovar Reserva ]   [ ✕ Rejeitar Reserva ]          |
+------------------------------------------------------------------------------+
```

---

## 5. Wireframes de Funcionalidades Futuras (Roadmap Pós-v1.0)

### W06 — Perfil de Usuário Avançado
```text
+------------------------------------------+
| ← Perfil                                |  [X]
+------------------------------------------+
| Foto de perfil (placeholder)            |
| Nombre: [_______]                         |
| Email: [_______]                          |
| Curso / Faculdade: [BCC — ICEB]          |
|                                           |
| Estadísticas rápidas:                    |
| - Reservas realizadas: 12                |
| - Saldo de cota semanal: 4.0h / 6.0h     |
| - No-shows (30 dias): 0 / 3              |
|                                           |
| Botones:                                  |
| [Editar perfil]   [Cambiar contraseña]   |
+------------------------------------------+
```

### W07 — Configuração de Notificações
```text
+------------------------------------------+
| ← Notificaciones                         |  [X]
+------------------------------------------+
| Tipos de notificación:                   |
| ✓ Confirmación de reserva (RN-01)        |
| ✓ Aviso de cancelamento por bloqueio     |
| ✓ Lembrete 30 min antes do horário       |
| ✓ Decisão sobre reserva especial (T9)    |
|                                           |
| Canais: [✓] E-mail institucional [ ] Push|
| [Guardar configuraciones]                 |
+------------------------------------------+
```

### W08 — Ajuda e Guia do Sistema
```text
+------------------------------------------+
| ← Ayuda y Guía                           |  [X]
+------------------------------------------+
| Bem-vindo ao UNISpace                    |
| 1. Entre com seu e-mail institucional    |
| 2. Consulte horários livres na Agenda    |
| 3. Reserve respeitando sua cota (6h/sem) |
| 4. Cancele até 2h antes sem penalidade   |
| [Ver Regras RN-01..RN-13] [Suporte TI]   |
+------------------------------------------+
```

### W09 — Relatórios Gerenciais de Uso (T10 / HU-12)
```text
+------------------------------------------------------------------------------+
| 📈 Relatórios Gerenciais de Uso e Equidade         [Exportar CSV] [PDF]      |
+------------------------------------------------------------------------------+
| Período: [2026-11-01] a [2026-11-30]   Faculdade: [Todas v]  Tipo: [Todos v] |
+------------------------------------------------------------------------------+
| Taxa de Ocupação: 74%  | Total Reservas: 312 | Taxa de No-Show: 3.2%         |
| Distribuição por Curso: BCC ████████ 34% | EC ███████ 31% | SI ███████ 35%   |
+------------------------------------------------------------------------------+
```

---

## 6. User Flows Documentados

### User Flow 1 — Fluxo Completo de Consulta → Reserva → Cancelamento
1. Usuário acessa `/login`, informa e-mail institucional (`RN-02`) e senha; recebe token JWT.
2. É direcionado à Agenda (`/agenda`), aplica filtros de data/tipo/capacidade (`T5`) e visualiza slots em tempo real (`LIVRE`, `OCUPADO`, `BLOQUEADO`).
3. Clica em um slot livre, informa participantes (`RN-09`) e finalidade, e confirma a reserva (`T6`).
4. Backend valida atômicamente `RN-01`..`RN-13`; se confirmado, exibe código `RES-XXXXXX` e inclui em `/minhas-reservas`.
5. Caso não possa comparecer, cancela em `/minhas-reservas` (`T7`): com $\ge 2\text{h}$ de antecedência, devolve horas à cota (`RN-05`) e libera o slot imediatamente.

### User Flow 2 — Recuperação de Contraseña (Roadmap)
1. Usuário clica em *"Esqueci minha senha"* na tela de login e informa o e-mail institucional.
2. Sistema valida domínio institucional e dispara link temporário de redefinição.
3. Usuário define e confirma nova senha atendendo aos requisitos de segurança (`RNF2`).

---

## 7. Componentes UI Reutilizáveis Especificados

| Componente | Propriedades Principais | Uso |
|---|---|---|
| `AlertComponent` | `type ('success'\|'error'\|'warning'\|'info')`, `title`, `message`, `timeout` | Feedback de reservas, bloqueios e aprovações |
| `SkeletonComponent` | `active`, `height`, `width`, `borderRadius` | Carregamento assíncrono de agenda e filas |
| `ErrorStateComponent` | `error ({ codigo, mensagem })`, `showButton`, `onRetry` | Estados de falha de rede ou permissão |
| `SlotStatusBadge` | `status ('LIVRE'\|'OCUPADO'\|'BLOQUEADO'\|'PENDENTE_APROVACAO')` | Indicação cromática acessível na agenda e filas |

---

## 8. Critérios de Aceitação (Issue #15 / T17)

- [x] Wireframes completos das telas principais (T5 Busca de disponibilidade, T6 Formulário de reserva, T7 Minhas reservas, T8 Manutenção, T9.2 Fila de aprovação)
- [x] Wireframes das telas futuras do roadmap (Perfil avançado, Notificações, Ajuda, Relatórios de uso)
- [x] Protótipo navegável interativo em HTML (`docs/UX/prototipo-navegavel.html`)
- [x] Mapa de navegação Mermaid e tokens do Design System documentados
- [x] User flows e catálogo de componentes UI especificados
- [x] Zero impacto no código de produção e nos testes automatizados
