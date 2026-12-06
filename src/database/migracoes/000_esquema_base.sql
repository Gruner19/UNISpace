-- ============================================================================
-- UNISpace — Esquema Base Completo (incluye T6.1, T9.1, P0.5/P2.2)
-- PostgreSQL 15+
-- Este archivo consolida todo el esquema necesario para el backend.
-- ============================================================================

BEGIN;

-- 1. Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- 2. Tipos Enumerados
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tipo_espaco_enum') THEN
        CREATE TYPE tipo_espaco_enum AS ENUM (
            'SALA_ESTUDO',
            'LABORATORIO',
            'AUDITORIO',
            'AREA_ESPORTIVA'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_reserva_enum') THEN
        CREATE TYPE status_reserva_enum AS ENUM (
            'CONFIRMADA',
            'CANCELADA_USUARIO',
            'CANCELADA_ADMIN',
            'CANCELADA_BLOQUEIO',
            'CONCLUIDA',
            'NO_SHOW',
            'PENDENTE_APROVACAO'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'acao_auditoria_enum') THEN
        CREATE TYPE acao_auditoria_enum AS ENUM (
            'CRIACAO_RESERVA',
            'CANCELAMENTO_RESERVA',
            'CANCELAMENTO_POR_BLOQUEIO',
            'CRIACAO_BLOQUEIO',
            'REGISTRO_NO_SHOW',
            'APROVACAO_RESERVA',
            'REJEICAO_RESERVA',
            'SORTEIO_PRIORIDADE'
        );
    END IF;
END$$;

-- 3. Tabla de Cursos (P0.5 / P2.2 / RN-04)
CREATE TABLE IF NOT EXISTS cursos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(120) NOT NULL,
    faculdade VARCHAR(80),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabla de Espacios
CREATE TABLE IF NOT EXISTS espacos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nome VARCHAR(120) NOT NULL,
    tipo tipo_espaco_enum NOT NULL,
    capacidade INTEGER NOT NULL CHECK (capacidade >= 1),
    localizacao VARCHAR(200) NOT NULL,
    predio VARCHAR(80),
    duracao_minima_minutos INTEGER NOT NULL DEFAULT 30 CHECK (duracao_minima_minutos >= 30),
    duracao_maxima_minutos INTEGER NOT NULL DEFAULT 180 CHECK (duracao_maxima_minutos >= duracao_minima_minutos),
    bloco_minutos INTEGER NOT NULL DEFAULT 30 CHECK (bloco_minutos IN (30, 60)),
    horario_nobre_inicio TIME,
    horario_nobre_fim TIME,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(150) NOT NULL,
    email_institucional VARCHAR(180) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    perfil VARCHAR(30) NOT NULL DEFAULT 'ESTUDANTE' CHECK (perfil IN ('ESTUDANTE', 'DOCENTE', 'ADMINISTRADOR')),
    cota_semanal_horas NUMERIC(4,2) NOT NULL DEFAULT 6.00,
    no_shows_ultimos_30_dias INTEGER NOT NULL DEFAULT 0,
    suspenso_ate TIMESTAMPTZ,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    curso_id UUID REFERENCES cursos(id) ON DELETE SET NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabla de Bloqueios (Manutenção)
CREATE TABLE IF NOT EXISTS bloqueios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    espaco_id UUID NOT NULL REFERENCES espacos(id) ON DELETE RESTRICT,
    administrador_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL CHECK (data_fim >= data_inicio),
    horario_inicio TIME NOT NULL,
    horario_fim TIME NOT NULL CHECK (horario_fim > horario_inicio),
    motivo TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO', 'ENCERRADO', 'CANCELADO')),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabla de Reservas
CREATE TABLE IF NOT EXISTS reservas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_confirmacao VARCHAR(16) UNIQUE NOT NULL,
    espaco_id UUID NOT NULL REFERENCES espacos(id) ON DELETE RESTRICT,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    curso_id UUID REFERENCES cursos(id) ON DELETE SET NULL,
    data DATE NOT NULL,
    horario_inicio TIME NOT NULL,
    horario_fim TIME NOT NULL,
    numero_participantes INTEGER NOT NULL CHECK (numero_participantes >= 1),
    finalidade TEXT NOT NULL CHECK (char_length(trim(finalidade)) >= 5),
    status status_reserva_enum NOT NULL DEFAULT 'CONFIRMADA',
    contabiliza_cota BOOLEAN NOT NULL DEFAULT TRUE,
    cancelada_em TIMESTAMPTZ,
    motivo_cancelamento TEXT,
    ip_solicitante VARCHAR(64),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Restricción de coherencia básica de intervalo de tiempo
    CONSTRAINT chk_reservas_intervalo_valido CHECK (horario_fim > horario_inicio)
);

-- 8. Constraint de Exclusión GiST Anti-Sobreposição (RN-01, RN-10)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'excl_reservas_sem_sobreposicao_horario'
    ) THEN
        ALTER TABLE reservas
        ADD CONSTRAINT excl_reservas_sem_sobreposicao_horario
        EXCLUDE USING gist (
            espaco_id WITH =,
            tsrange((data + horario_inicio), (data + horario_fim), '[)') WITH &&
        )
        WHERE (status = 'CONFIRMADA');
    END IF;
END$$;

-- 9. Tabla de Prioridades Rotativas (RN-04 / P2.2)
CREATE TABLE IF NOT EXISTS prioridades_rotativas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    espaco_id UUID NOT NULL REFERENCES espacos(id) ON DELETE RESTRICT,
    semana_referencia DATE NOT NULL, -- lunes de la semana (ISO)
    curso_prioritario_id UUID NOT NULL REFERENCES cursos(id) ON DELETE RESTRICT,
    horas_usadas_semana_anterior NUMERIC(6,2) NOT NULL DEFAULT 0,
    janela_exclusiva_inicio TIMESTAMPTZ NOT NULL,
    janela_exclusiva_fim TIMESTAMPTZ NOT NULL,
    desempate_por_sorteio BOOLEAN NOT NULL DEFAULT FALSE,
    ranking_semana_anterior JSONB NOT NULL DEFAULT '[]'::jsonb,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (espaco_id, semana_referencia)
);

-- 10. Tabla Imutável de Auditoria de Reservas (RN-13)
CREATE TABLE IF NOT EXISTS auditoria_reservas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reserva_id UUID REFERENCES reservas(id) ON DELETE RESTRICT,
    bloqueio_id UUID REFERENCES bloqueios(id) ON DELETE RESTRICT,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    acao acao_auditoria_enum NOT NULL,
    status_anterior VARCHAR(40),
    status_novo VARCHAR(40),
    detalhes JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_solicitante VARCHAR(64),
    data_hora TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Trigger de Imutabilidad Estrita en Auditoria (Append-Only para RN-13)
CREATE OR REPLACE FUNCTION fn_impedir_mutacao_auditoria()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'VIOLACAO_AUDITORIA_IMUTAVEL: Registros na tabela auditoria_reservas sao imutaveis e nao podem sofrer %.', TG_OP
        USING ERRCODE = '42501';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_impedir_mutacao_auditoria ON auditoria_reservas;
CREATE TRIGGER trg_impedir_mutacao_auditoria
BEFORE UPDATE OR DELETE ON auditoria_reservas
FOR EACH ROW
EXECUTE FUNCTION fn_impedir_mutacao_auditoria();

-- 12. Trigger Defensiva de Integridad en BD: Espacio Activo (RN-12), Capacidad (RN-09), Bloqueios (RN-06), Duración (RN-08)
CREATE OR REPLACE FUNCTION fn_validar_regras_reserva_bd()
RETURNS TRIGGER AS $$
DECLARE
    v_espaco_ativo BOOLEAN;
    v_capacidade INTEGER;
    v_duracao_min INTEGER;
    v_duracao_max INTEGER;
    v_duracao_solicitada INTEGER;
    v_conflito_bloqueio INTEGER;
BEGIN
    -- Solo valida en inserciones o si la reserva permanece CONFIRMADA
    IF NEW.status = 'CONFIRMADA' THEN
        SELECT ativo, capacidade, duracao_minima_minutos, duracao_maxima_minutos
          INTO v_espaco_ativo, v_capacidade, v_duracao_min, v_duracao_max
          FROM espacos
         WHERE id = NEW.espaco_id
         FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'ESPACO_NAO_ENCONTRADO: O espaco informado nao existe.'
                USING ERRCODE = 'P0002';
        END IF;

        -- RN-12: Espaços desactivados não aceitam novas reservas
        IF NOT v_espaco_ativo THEN
            RAISE EXCEPTION 'ESPACO_INATIVO: Espacos desativados nao aceitam novas reservas (RN-12).'
                USING ERRCODE = '23514';
        END IF;

        -- RN-09: Número de participantes não pode exceder a capacidade
        IF NEW.numero_participantes > v_capacidade THEN
            RAISE EXCEPTION 'CAPACIDADE_EXCEDIDA: Participantes (%) excedem a capacidade do espaco (%) (RN-09).',
                NEW.numero_participantes, v_capacidade
                USING ERRCODE = '23514';
        END IF;

        -- RN-08: Validación de duración mínima y máxima
        v_duracao_solicitada := EXTRACT(EPOCH FROM (NEW.horario_fim - NEW.horario_inicio)) / 60;
        IF v_duracao_solicitada < v_duracao_min OR v_duracao_solicitada > v_duracao_max THEN
            RAISE EXCEPTION 'DURACAO_INVALIDA: Duracao solicitada (% min) fora dos limites permitidos [% a % min] (RN-08).',
                v_duracao_solicitada, v_duracao_min, v_duracao_max
                USING ERRCODE = '23514';
        END IF;

        -- RN-06: Bloqueio do administrador tem prioridade
        SELECT COUNT(*) INTO v_conflito_bloqueio
          FROM bloqueios b
         WHERE b.espaco_id = NEW.espaco_id
           AND b.status = 'ATIVO'
           AND b.data_inicio <= NEW.data
           AND b.data_fim >= NEW.data
           AND b.horario_inicio < NEW.horario_fim
           AND b.horario_fim > NEW.horario_inicio;

        IF v_conflito_bloqueio > 0 THEN
            RAISE EXCEPTION 'ESPACO_BLOQUEADO_MANUTENCAO: Existe bloqueio administrativo ativo para este espaco e horario (RN-06).'
                USING ERRCODE = '23P01';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validar_regras_reserva_bd ON reservas;
CREATE TRIGGER trg_validar_regras_reserva_bd
BEFORE INSERT OR UPDATE ON reservas
FOR EACH ROW
EXECUTE FUNCTION fn_validar_regras_reserva_bd();

-- 13. Trigger Automática de Registro de Auditoria (RN-13)
CREATE OR REPLACE FUNCTION fn_registrar_auditoria_automatica_reserva()
RETURNS TRIGGER AS $$
DECLARE
    v_acao acao_auditoria_enum;
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO auditoria_reservas (
            reserva_id, usuario_id, acao, status_anterior, status_novo, detalhes, ip_solicitante
        ) VALUES (
            NEW.id,
            NEW.usuario_id,
            'CRIACAO_RESERVA',
            NULL,
            NEW.status::TEXT,
            jsonb_build_object(
                'espaco_id', NEW.espaco_id,
                'data', NEW.data,
                'horario_inicio', NEW.horario_inicio,
                'horario_fim', NEW.horario_fim,
                'codigo_confirmacao', NEW.codigo_confirmacao
            ),
            NEW.ip_solicitante
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        -- T9.1: aprobación y rechazo de reserva especial
        IF OLD.status = 'PENDENTE_APROVACAO' AND NEW.status = 'CONFIRMADA' THEN
            v_acao := 'APROVACAO_RESERVA';
        ELSIF OLD.status = 'PENDENTE_APROVACAO' AND NEW.status = 'CANCELADA_ADMIN' THEN
            v_acao := 'REJEICAO_RESERVA';
        ELSIF NEW.status = 'CANCELADA_BLOQUEIO' THEN
            v_acao := 'CANCELAMENTO_POR_BLOQUEIO';
        ELSIF NEW.status = 'NO_SHOW' THEN
            v_acao := 'REGISTRO_NO_SHOW';
        ELSE
            v_acao := 'CANCELAMENTO_RESERVA';
        END IF;

        INSERT INTO auditoria_reservas (
            reserva_id, usuario_id, acao, status_anterior, status_novo, detalhes, ip_solicitante
        ) VALUES (
            NEW.id,
            NEW.usuario_id,
            v_acao,
            OLD.status::TEXT,
            NEW.status::TEXT,
            jsonb_build_object(
                'espaco_id', NEW.espaco_id,
                'data', NEW.data,
                'motivo_cancelamento', NEW.motivo_cancelamento,
                'contabiliza_cota', NEW.contabiliza_cota
            ),
            NEW.ip_solicitante
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_registrar_auditoria_automatica_reserva ON reservas;
CREATE TRIGGER trg_registrar_auditoria_automatica_reserva
AFTER INSERT OR UPDATE ON reservas
FOR EACH ROW
EXECUTE FUNCTION fn_registrar_auditoria_automatica_reserva();

-- 14. Índices de Performance (RNF1 < 2s)
CREATE INDEX IF NOT EXISTS idx_reservas_espaco_data_status
    ON reservas (espaco_id, data, status, horario_inicio, horario_fim);

CREATE INDEX IF NOT EXISTS idx_reservas_usuario_semana
    ON reservas (usuario_id, data, status)
    WHERE contabiliza_cota = TRUE;

CREATE INDEX IF NOT EXISTS idx_auditoria_reserva_id
    ON auditoria_reservas (reserva_id, data_hora DESC);

CREATE INDEX IF NOT EXISTS idx_auditoria_usuario_id
    ON auditoria_reservas (usuario_id, data_hora DESC);

CREATE INDEX IF NOT EXISTS idx_bloqueios_espaco_data_status
    ON bloqueios (espaco_id, data_inicio, data_fim, status);

COMMIT;