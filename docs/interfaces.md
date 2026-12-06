# Telas — UNISpace

Plataforma web para gestão e reserva centralizada e equitativa dos espaços compartilhados da universidade.

---

## Relação Geral de Telas do Sistema

| Tela | Histórias Atendidas | Sprint | Status | Captura |
|---|---|:---:|:---:|:---:|
| **T01 — Autenticação Institucional (Login)** | HU-01 | 1 | **implementada** | [`t01-login.png`](img/t01-login.png) |
| **T02 — Consulta de Disponibilidade e Catálogo de Espaços** | HU-02, HU-08 | 2 | **implementada** | [`t02-consulta-disponibilidade.png`](img/t02-consulta-disponibilidade.png) |
| **T03 — Detalhe do Espaço e Agenda Semanal** | HU-02, HU-09 | 2 | integrada em T02 | — |
| **T04 — Formulário de Realização de Reserva** | HU-03, HU-04, HU-07, HU-13 | 2 | integrada em T02 | — |
| **T05 — Minhas Reservas e Histórico** | HU-03, HU-05, HU-10 | 2 | **implementada** | [`t05-minhas-reservas.png`](img/t05-minhas-reservas.png) |
| **T06 — Gestão e Cadastro de Espaços (Administração)** | HU-06 | 3 | **implementada** | [`t06-gestao-espacos.png`](img/t06-gestao-espacos.png) |
| **T07 — Bloqueio Administrativo de Espaço** | HU-09 | 3 | **implementada (T8)** | integrada em T06 |
| **T08 — Relatórios Gerenciais de Ocupação e Uso** | HU-12 | 4 | planejada (roadmap) | — |
| **T09 — Perfil de Usuário Avançado** | — | 4 | **implementada** | [`t09-perfil-avancado.png`](img/t09-perfil-avancado.png) |
| **T10 — Configuração de Notificações** | HU-11 | 4 | **implementada** | [`t10-notificacoes.png`](img/t10-notificacoes.png) |
| **T11 — Ajuda e Guia do Sistema** | — | 4 | **implementada** | [`t11-ajuda-guia.png`](img/t11-ajuda-guia.png) |

---

## T01 — Autenticação Institucional (Login)
*Histórias:* HU-01 · *Sprint:* 1 · *Status:* **implementada**

Tela de acesso inicial do sistema (`/login`). Apresenta o logotipo do UNISpace, campos para inserção do e-mail institucional (`@ufop.edu.br`, `@aluno.ufop.edu.br`, `@unitru.edu.pe`, `@universidade.br`) e senha, botão "Entrar no Sistema", opção "Lembrar meu acesso" e link para cadastro (`/registrar`).

![Print da tela de autenticação institucional](img/t01-login.png)

---

## T02 — Consulta de Disponibilidade e Catálogo de Espaços
*Histórias:* HU-02, HU-08 · *Sprint:* 2 · *Status:* **implementada**

Tela principal após o login (`/agenda`). Apresenta a **Agenda Única** do dia selecionado e o painel de filtros (data, tipo de espaço, capacidade mínima, faixa de horário e botão limpar filtros), listando espaços com status visual e horários disponíveis.

![Print da tela de consulta de disponibilidade](img/t02-consulta-disponibilidade.png)

---

## T05 — Minhas Reservas e Histórico
*Histórias:* HU-03, HU-05, HU-10 · *Sprint:* 2 · *Status:* **implementada**

Painel do usuário autenticado (`/minhas-reservas`) exibindo suas reservas ativas com espaço, data, faixa horária, código de confirmação (`CONF-XXXX` / `RES-XXXXXX`) e ação "Cancelar Reserva" integrada a `DELETE /api/v1/reservas/:reservaId` (`RN-05`, `RN-11`).

![Print da tela de minhas reservas e histórico](img/t05-minhas-reservas.png)

---

## T06 — Gestão e Cadastro de Espaços (Administração)
*Histórias:* HU-06, HU-09 · *Sprint:* 3 · *Status:* **implementada**

Painel administrativo (`/admin/espacos`) restrito a administradores para cadastro de novos espaços, ativação/desativação com preservação do histórico (`RN-12`) e gestão de bloqueios de manutenção (`RN-06`, `RN-07`).

![Print da tela de gestão de espaços](img/t06-gestao-espacos.png)

---

## T09 — Perfil de Usuário Avançado
*Sprint:* 4 · *Status:* **implementada**

Tela de perfil (`/perfil/avancado`) exibindo dados institucionais e estatísticas do usuário autenticado.

![Print da tela de perfil avançado](img/t09-perfil-avancado.png)

---

## T10 — Configuração de Notificações
*Histórias:* HU-11 · *Sprint:* 4 · *Status:* **implementada**

Tela de preferências de notificações (`/notificacoes`) para lembretes de reservas, avisos de bloqueio administrativo e atualizações do sistema.

![Print da tela de notificações](img/t10-notificacoes.png)

---

## T11 — Ajuda e Guia do Sistema
*Sprint:* 4 · *Status:* **implementada**

Central de ajuda (`/help/guia`) apresentando o passo a passo de uso da plataforma e resumo das regras de negócio.

![Print da tela de ajuda e guia do sistema](img/t11-ajuda-guia.png)
