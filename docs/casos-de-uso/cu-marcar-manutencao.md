# Especificação de Caso de Uso: CU-05 — Marcar Ambiente em Manutenção (T8)

---

## 1. Identificação e Metadados

| Atributo | Detalhe |
|---|---|
| **Identificador** | **CU-05** (vinculado à Issue **#9 / T8** no cronograma Kanban) |
| **Nome** | Marcar Ambiente em Manutenção (Bloqueio Administrativo) |
| **Responsável (Execução)** | Jordan Rivaldo Correa García (I3) |
| **Domínio Arquitetural** | Administração, Bloqueios Soberanos e Notificação em Cascata |
| **Dependências Técnicas** | T4 (Diagrama de Casos de Uso UML), T13 (Regras de Negócio), T8.1 (`POST/PUT/DELETE /api/v1/bloqueios`) |
| **Status** | Implementado (Backend + Frontend + Testes) |

---

## 2. Rastreabilidade com Artefatos do Projeto

- **Diagrama de Casos de Uso (T4):** Detalha o caso de uso `UC10: Bloquear espaço`, associado ao ator `Administrador`.
- **História de Usuário:**
  - **HU-09 (Média):** *Como administrador, quero bloquear um espaço por manutenção ou evento, para que ninguém reserve nesse período.*
- **Regras de Negócio Relacionadas (T13 / P0.5):**
  - **RN-06:** Um bloqueio do administrador tem prioridade sobre qualquer reserva.
  - **RN-07:** Quando um bloqueio cancela uma reserva, o usuário afetado é avisado automaticamente.
  - **RN-12:** Espaços desativados/bloqueados não aceitam novas reservas, mas o histórico é mantido.
  - **RN-13:** Todas as reservas, cancelamentos e bloqueios ficam registrados para auditoria.

---

## 3. Sumário e Objetivo

Permitir que um **Administrador** autenticado marque um espaço físico compartilhado (sala de estudo, laboratório, auditório ou área esportiva) em **manutenção** ou interdição por um período específico (`dataInicio` a `dataFim`, com faixa de horário opcional `horarioInicio`–`horarioFim` e justificativa obrigatória).

Ao confirmar ou ampliar o bloqueio, o sistema garante precedência soberana (`RN-06`): impede imediatamente novas reservas no período, cancela em cascata quaisquer reservas ativas conflitantes (alterando o status para `CANCELADA_BLOQUEIO` sem penalizar a cota semanal do estudante), registra tanto o bloqueio quanto cada cancelamento na trilha de auditoria (`RN-13`) e enfileira avisos automáticos para todos os usuários afetados (`RN-07`).

---

## 4. Atores

1. **Ator Primário:**
   - **Administrador:** Usuário autenticado com perfil `ADMINISTRADOR` responsável pela gestão física dos espaços da universidade.
2. **Atores Secundários / Serviços:**
   - **API de Bloqueios (`GET/POST/PUT/DELETE /api/v1/bloqueios`):** Valida permissões, datas/horários e executa o cancelamento em cascata (`aplicarBloqueioNasReservas`).
   - **Módulo de Auditoria e Notificações (`GET /api/v1/avisos/afectados`):** Persiste eventos `CRIACAO_BLOQUEIO` e `CANCELAMENTO_POR_BLOQUEIO` e disponibiliza avisos aos usuários impactados.

---

## 5. Pré-condições

1. O usuário está autenticado no sistema com perfil `ADMINISTRADOR` (JWT válido).
2. O espaço físico alvo está cadastrado no catálogo do UNISpace.

---

## 6. Pós-condições

### 6.1. Pós-condição de Sucesso
- Um novo bloqueio com status `ATIVO` é persistido para o espaço e período informados (ou um bloqueio existente é atualizado/removido).
- Na consulta de disponibilidade (`CU-02`), todos os slots cobertos pelo bloqueio aparecem como indisponíveis (`BLOQUEADO`).
- Todas as reservas ativas (`CONFIRMADA` / `PENDENTE_APROVACAO`) conflitantes no período são canceladas com status `CANCELADA_BLOQUEIO` e `contabilizaCota = false`.
- Cada usuário afetado recebe um aviso (`RESERVA_CANCELADA_BLOQUEIO`) contendo espaço, data, horário e motivo oficial do bloqueio (`RN-07`).
- A criação do bloqueio e os cancelamentos decorrentes ficam gravados em `auditoria` (`RN-13`).

### 6.2. Pós-condição de Falha
- Se o usuário não for administrador (`403`) ou se datas/horários forem inválidos (`400`), nenhum bloqueio é gravado e nenhuma reserva é afetada.

---

## 7. Fluxo Principal (Cenário de Sucesso)

| Passo | Ator (Administrador) | Sistema (UNISpace) |
|:---:|---|---|
| **1** | Acessa o painel **"Admin Espaços"** (`/admin/espacos`). | Carrega a lista de espaços (`GET /api/v1/espacos`) e a lista de bloqueios ativos (`GET /api/v1/bloqueios`). |
| **2** | Clica no botão **"🛠️ Manutenção"** no card do espaço desejado. | Abre/pré-seleciona o formulário de bloqueio de manutenção com o espaço escolhido e o expediente padrão (`07:00`–`22:00`). |
| **3** | Informa `dataInicio`, `dataFim`, faixa horária (`horarioInicio`, `horarioFim`) e o `motivo` técnico da manutenção, clicando em **"Confirmar Bloqueio"**. | — |
| **4** | — | Envia `POST /api/v1/bloqueios` autenticado com Bearer JWT. |
| **5** | — | Backend valida perfil `ADMINISTRADOR`, coerência das datas (`dataFim >= dataInicio`) e horários (`horarioFim > horarioInicio`). |
| **6** | — | Persiste o bloqueio com status `ATIVO`, identifica todas as reservas conflitantes no intervalo e as cancela com status `CANCELADA_BLOQUEIO` (`contabilizaCota = false`). |
| **7** | — | Registra `CANCELAMENTO_POR_BLOQUEIO` e `CRIACAO_BLOQUEIO` na auditoria (`RN-13`) e enfileira avisos `RESERVA_CANCELADA_BLOQUEIO` (`RN-07`). |
| **8** | — | Retorna HTTP `201 Created` com os dados do bloqueio e a lista `reservasAfetadas`. |
| **9** | Visualiza confirmação indicando que o espaço está marcado em manutenção (e quantas reservas conflitantes foram canceladas e notificadas) e vê o badge **"Em Manutenção"** no card do espaço. | Atualiza a listagem de bloqueios ativos na interface. |

---

## 8. Fluxos Alternativos

### FA01 — Edição de Bloqueio Existente (`PUT /api/v1/bloqueios/:id`)
1. Na lista de bloqueios ativos em `AdminEspacosPage`, o administrador clica em **"Editar"** em um bloqueio existente.
2. Ajusta a data final, horário ou motivo e clica em **"Salvar Alterações"**.
3. O frontend envia `PUT /api/v1/bloqueios/:id`. Caso a ampliação do período atinja novas reservas, o backend aplica o mesmo fluxo de cancelamento em cascata, auditoria e notificação.

### FA02 — Remoção / Encerramento de Manutenção (`DELETE /api/v1/bloqueios/:id`)
1. Concluída a manutenção, o administrador clica em **"Liberar Espaço"** no bloqueio ativo.
2. O frontend envia `DELETE /api/v1/bloqueios/:id`, liberando imediatamente o espaço na agenda única.

---

## 9. Fluxos de Exceção

- **FE01 — Usuário sem perfil de Administrador (`403 PERFIL_NAO_AUTORIZADO`):** Tentativa de criar, editar ou remover bloqueios por estudante ou docente é bloqueada pelo backend.
- **FE02 — Período ou horário incoerente (`400 PERIODO_INVALIDO` / `400 HORARIO_INVALIDO`):** `dataFim < dataInicio` ou `horarioFim <= horarioInicio` retorna erro explicativo antes da gravação.
- **FE03 — Bloqueio inexistente (`404 BLOQUEIO_NAO_ENCONTRADO`):** Edição ou remoção de ID inválido retorna `404`.
