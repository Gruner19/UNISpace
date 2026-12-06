# Diagrama de Sequência UML — "Reservar Ambiente" (T16)

---

## 1. Identificação e Metadados

| Atributo | Detalhe |
|---|---|
| **Tarefa / Issue** | **T16** — Diagrama de sequência "Reservar ambiente" ([#14](https://github.com/Gruner19/UNISpace/issues/14)) |
| **Caso de Uso Modelado** | **CU-03 / T6** — Reservar Ambiente (`docs/casos-de-uso/cu-reservar-ambiente.md`) |
| **Código-Fonte Referenciado** | `src/backend/src/app.js`, `reservaController.js`, `reservaValidator.js`, `reservaService.js`, `prioridadeService.js`, `reservaRepository.js` |
| **Regras de Negócio Cobertas** | `RN-01`, `RN-02`, `RN-03`, `RN-04`, `RN-06`, `RN-08`, `RN-09`, `RN-10`, `RN-12`, `RN-13` |
| **Arquivos Entregues** | [`docs/diagramas/diagrama-sequencia-reserva.puml`](./diagrama-sequencia-reserva.puml) (PlantUML) e este documento com Mermaid nativo |

---

## 2. Diagrama de Sequência (Renderização Nativa Mermaid)

> A versão fonte completa em **PlantUML** está disponível em [`diagrama-sequencia-reserva.puml`](./diagrama-sequencia-reserva.puml). Abaixo está a representação equivalente em **Mermaid** para visualização direta no GitHub:

```mermaid
sequenceDiagram
    autonumber
    actor USR as Usuário (Estudante/Docente)
    participant UI as AgendaPage (Frontend)
    participant AUTH as AuthMiddleware (JWT)
    participant CTRL as ReservaController
    participant VAL as ReservaValidator
    participant SVC as ReservaService
    participant PRIO as PrioridadeService (RN-04)
    participant REPO as ReservaRepository (Lock/ACID)
    database DB as Banco / Auditoria

    USR->>UI: Seleciona espaço, data, horário, participantes e finalidade
    UI->>AUTH: POST /api/v1/reservas (Bearer JWT)
    AUTH->>CTRL: identificarUsuarioOpcional() -> req.usuario
    CTRL->>SVC: criarReservaAtomica(payload, usuario)

    SVC->>VAL: validarEmailInstitucional(usuario.email)
    alt Não autenticado ou domínio externo (RN-02)
        VAL-->>SVC: ErroDominioReserva (401 / 403)
        SVC-->>CTRL: Propaga erro
        CTRL-->>UI: HTTP 401 / 403 (EMAIL_NAO_INSTITUCIONAL)
        UI-->>USR: Exibe alerta de acesso restrito
    else E-mail institucional válido
        VAL-->>SVC: OK
        SVC->>VAL: validarPayloadCriacaoReserva() + calcularDuracaoMinutos()
        VAL-->>SVC: duracaoMinutos

        critical Transação Atômica Serializada por espacoId (RN-10)
            SVC->>REPO: executarEmTransacaoAtomica(espacoId)
            REPO->>DB: BEGIN + LOCK espaço (SELECT ... FOR UPDATE)
            REPO->>DB: buscarEspacoPorId(espacoId)
            DB-->>REPO: espaco

            alt Espaço não encontrado (404) ou inativo (RN-12 -> 422)
                REPO->>DB: ROLLBACK + libera lock
                CTRL-->>UI: HTTP 404 / 422
                UI-->>USR: Espaço indisponível
            else Espaço ativo
                SVC->>VAL: validarDuracaoReserva (RN-08) + validarCapacidadeEspaco (RN-09)
                alt Duração/bloco inválido ou acima da capacidade
                    REPO->>DB: ROLLBACK + libera lock
                    CTRL-->>UI: HTTP 422 (DURACAO_FORA_DO_LIMITE / CAPACIDADE_EXCEDIDA)
                    UI-->>USR: Informa limite do espaço
                else Regras físicas válidas
                    SVC->>REPO: listarBloqueiosAtivosEspacoData(espacoId, data)
                    REPO->>DB: SELECT bloqueios ATIVO
                    DB-->>REPO: bloqueiosAtivos

                    alt Conflito com bloqueio administrativo (RN-06)
                        REPO->>DB: ROLLBACK + libera lock
                        CTRL-->>UI: HTTP 409 (ESPACO_BLOQUEADO_ADMIN)
                        UI-->>USR: Exibe motivo do bloqueio de manutenção
                    else Sem bloqueio ativo
                        SVC->>REPO: listarReservasConfirmadasEspacoData(espacoId, data)
                        REPO->>DB: SELECT reservas CONFIRMADA
                        DB-->>REPO: reservasConfirmadas

                        alt Conflito de horário S1 < E2 && E1 > S2 (RN-01 / RN-10)
                            REPO->>DB: ROLLBACK + libera lock
                            CTRL-->>UI: HTTP 409 (CONFLITO_HORARIO_RESERVA)
                            UI-->>USR: Horário já ocupado (concorrência tratada)
                        else Horário livre
                            SVC->>REPO: listarReservasContabilizadasUsuario(usuarioId)
                            REPO->>DB: SELECT reservas contabilizaCota = true
                            DB-->>REPO: reservasUsuario

                            alt Cota > 6h/sem ou >= 2 ativas (RN-03)
                                REPO->>DB: ROLLBACK + libera lock
                                CTRL-->>UI: HTTP 422 (COTA_SEMANAL_EXCEDIDA)
                                UI-->>USR: Exibe saldo semanal restante
                            else Dentro da cota
                                opt Escala de prioridade rotativa ativa (RN-04)
                                    SVC->>PRIO: validarAcessoPrioritario(...)
                                    alt Janela 24h em horário nobre para outro curso
                                        REPO->>DB: ROLLBACK + libera lock
                                        CTRL-->>UI: HTTP 403 (PRIORIDADE_ROTATIVA_ATIVA)
                                        UI-->>USR: Informa curso prioritário da semana
                                    end
                                end

                                SVC->>REPO: inserirReserva(CONFIRMADA, codigoConfirmacao)
                                REPO->>DB: INSERT reservas (EXCLUDE USING gist)
                                SVC->>REPO: inserirAuditoria(CRIACAO_RESERVA)
                                REPO->>DB: INSERT auditoria_reservas (RN-13)

                                alt Erro de persistência na reserva ou auditoria
                                    REPO->>DB: ROLLBACK integral + libera lock
                                    CTRL-->>UI: HTTP 500 (ERRO_INTERNO_TRANSACAO)
                                    UI-->>USR: Erro interno — nenhuma alteração gravada
                                else Persistência íntegra
                                    REPO->>DB: COMMIT + libera lock
                                    REPO-->>SVC: reservaCriada
                                    SVC-->>CTRL: reservaCriada
                                    CTRL-->>UI: HTTP 201 Created (dados: reservaCriada)
                                    UI-->>USR: Exibe comprovante RES-XXXXXX
                                end
                            end
                        end
                    end
                end
            end
        end
    end
```

---

## 3. Matriz de Códigos HTTP, Fragmentos e Rastreabilidade com Testes

| Cenário / Fragmento UML | Regra de Negócio | Status HTTP | Código Semântico | Validação Automatizada |
|---|---|:---:|---|---|
| Fluxo principal (sucesso) | RN-01..RN-13 | `201` | — | `reserva.integration.test.js` |
| Usuário não autenticado | RN-02 | `401` | `USUARIO_NAO_AUTENTICADO` | `auth.integration.test.js` |
| E-mail não institucional | RN-02 | `403` | `EMAIL_NAO_INSTITUCIONAL` | `reserva.unit.test.js` / `integration` |
| Janela 24h prioridade rotativa | RN-04 | `403` | `PRIORIDADE_ROTATIVA_ATIVA` | `prioridade.integration.test.js` |
| Espaço inexistente | — | `404` | `ESPACO_NAO_ENCONTRADO` | `reserva.integration.test.js` |
| Bloqueio de manutenção ativo | RN-06 | `409` | `ESPACO_BLOQUEADO_ADMIN` | `reserva.integration.test.js` |
| Conflito / Concorrência simultânea | RN-01, RN-10 | `409` | `CONFLITO_HORARIO_RESERVA` | `reserva.integration.test.js` + `001_t6_1...sql` |
| Espaço desativado | RN-12 | `422` | `ESPACO_INATIVO` | `espacos.integration.test.js` |
| Duração / bloco inválido | RN-08 | `422` | `DURACAO_FORA_DO_LIMITE` | `reserva.unit.test.js` |
| Superlotação de participantes | RN-09 | `422` | `CAPACIDADE_EXCEDIDA` | `reserva.unit.test.js` / `integration` |
| Cota semanal / reservas ativas | RN-03 | `422` | `COTA_SEMANAL_EXCEDIDA` | `espacos.integration.test.js` |
| Falha na auditoria (Rollback ACID) | RN-13 | `500` | `ERRO_INTERNO_TRANSACAO` | `reserva.integration.test.js` |

---

## 4. Garantias de Concorrência (Dupla Camada)

1. **Camada de Aplicação (`ReservaRepository.executarEmTransacaoAtomica`):** Serializa requisições concorrentes por `espacoId` via mutex/lock exclusivo e mantém snapshots para *rollback* integral caso a gravação de auditoria falhe.
2. **Camada de Banco de Dados (`001_t6_1_restricao_anti_sobreposicao_e_auditoria.sql`):** Impõe fisicamente no PostgreSQL `EXCLUDE USING gist (espaco_id WITH =, tsrange(...) WITH &&) WHERE (status = 'CONFIRMADA')`, tornando impossível a dupla confirmação mesmo sob múltiplas instâncias do backend.
