# Modelo relacional — UNISpace (P0.4 / #52)

> Fuente de verdad ejecutable: [`../migracoes/`](../migracoes/).
> `001_t6_1_restricao_anti_sobreposicao_e_auditoria.sql` ya creó las tablas
> base (con `IF NOT EXISTS`, para compatibilidad con P0.4); `002_t9_aprovacao_reserva.sql`
> extiende la auditoría para T9.1. Este documento es el diagrama leíble del esquema.
> PostgreSQL 15+.

## Entidades y claves

| Tabla | PK | FKs / unicidades | Columnas de negocio |
|---|---|---|---|
| `espacios` (`espacos`) | `id` UUID | `codigo` UNIQUE | `nombre`, `tipo` (`tipo_espaco_enum`), `capacidad >= 1`, `localizacao`, `predio`, duraciones/bloco (RN-08), `activo` (RN-12), `criado_em` |
| `usuarios` | `id` UUID | `email_institucional` UNIQUE | `nombre`, `senha_hash`, `perfil` (`ESTUDANTE`/`DOCENTE`/`ADMINISTRADOR`), `cota_semanal_horas` (def. 6.00, RN-03), `no_shows_ultimos_30_dias`, `suspenso_ate`, `activo` |
| `bloqueios` (`bloqueios`) | `id` UUID | `espaco_id → espacos`, `administrador_id → usuarios` | `data_inicio`, `data_fim >= data_inicio`, **`horario_inicio`/`horario_fim` NOT NULL** (`horario_fim > horario_inicio`), `motivo`, `status` (`ATIVO`/`ENCERRADO`/`CANCELADO`) |
| `reservas` | `id` UUID | `espaco_id → espacos`, `usuario_id → usuarios`, `codigo_confirmacao` UNIQUE | `data`, `horario_inicio/fim` (`fim > inicio`), `numero_participantes >= 1` (RN-09), `finalidad >= 5 chars`, `status` (ver enums), `contabiliza_cota`, `cancelada_em`, `motivo_cancelamento`, `ip_solicitante` |
| `auditoria_reservas` | `id` UUID | `reserva_id → reservas`, `bloqueio_id → bloqueios`, `usuario_id → usuarios` | `acao` (ver enums), `status_anterior/novo`, `detalles` JSONB, `ip_solicitante`, `data_hora` — **inmutable** (trigger `fn_impedir_mutacao_auditoria`) |

## Enums

- `tipo_espaco_enum`: `SALA_ESTUDO`, `LABORATORIO`, `AUDITORIO`, `AREA_ESPORTIVA`
- `status_reserva_enum`: `CONFIRMADA`, `CANCELADA_USUARIO`, `CANCELADA_ADMIN`,
  `CANCELADA_BLOQUEIO`, `CONCLUIDA`, `NO_SHOW`, `PENDENTE_APROVACAO` (T9.1)
- `acao_auditoria_enum`: `CRIACAO_RESERVA`, `CANCELAMENTO_RESERVA`,
  `CANCELAMENTO_POR_BLOQUEIO`, `CRIACAO_BLOQUEIO`, `REGISTRO_NO_SHOW`,
  `APROVACAO_RESERVA` / `REJEICAO_RESERVA` (migración 002)

## Restricciones y triggers (defensa en profundidad BD + servicio)

| Mecanismo | Reglas |
|---|---|
| `EXCLUDE USING gist (espaco_id WITH =, tsrange(data+horario) WITH &&) WHERE status='CONFIRMADA'` | RN-01, RN-10 |
| `fn_validar_regras_reserva_bd` (BEFORE INSERT/UPDATE si queda `CONFIRMADA`) | RN-12 espacio activo, RN-09 capacidad, RN-08 duración, RN-06 bloqueo solapado, existencia del espacio |
| `fn_registrar_auditoria_automatica_reserva` (AFTER INSERT/UPDATE, redefinida en 002) | RN-13: mapea cada transición de estado a su `acao` (incl. `CANCELAMENTO_POR_BLOQUEIO` y aprobación/rechazo T9) |
| Trigger de inmutabilidad sobre `auditoria_reservas` | RN-13 append-only |
| Índices `idx_reservas_espaco_data_status`, `idx_reservas_usuario_semana` (parcial `contabiliza_cota`), `idx_auditoria_*` | RNF1 (< 2 s) |

## Notas de correspondencia con el backend en memoria

- El repositorio en memoria (`src/backend`) espeja este esquema: un bloqueo
  sin horario explícito cubre el expediente 07:00–22:00 (#42) y al crearse
  cancela las reservas `CONFIRMADA`/`PENDENTE_APROVACAO` solapadas con
  estado `CANCELADA_BLOQUEIO`, auditoría `CANCELAMENTO_POR_BLOQUEIO` y aviso
  al titular (RN-06/07/13, #44) — igual que el trigger + enum de la migración 001.
- No hay cambios de esquema pendientes para P0.4: si se separara el script
  base en `modelo/`, debe seguir siendo idempotente (`IF NOT EXISTS`) como 001.
