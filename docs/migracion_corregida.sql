-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- MIGRACIÓN CONSOLIDADA ASAMBLEA 360
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- Proyecto: asamblea360-vera
-- Fecha: 2026-02-15
-- 
-- Consolida:
-- ✓ Esquema Frontend (Lovable - base principal)
-- ✓ Backend WhatsApp/VERA/n8n (preserva toda la lógica)
-- ✓ RLS Policies
-- ✓ Funciones RPC
-- ✓ Triggers automáticos
-- ✓ Índices de rendimiento
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- ══════════════════════════════════════════════════════════════════
-- 1. EXTENSIONES REQUERIDAS
-- ══════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pgcrypto" SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "vector" SCHEMA extensions;

-- ══════════════════════════════════════════════════════════════════
-- 2. ENUMS PERSONALIZADOS
-- ══════════════════════════════════════════════════════════════════

DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'viewer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.estado_asamblea AS ENUM ('CONVOCADA', 'EN_SESION', 'CERRADA', 'CANCELADA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.estado_pregunta AS ENUM ('Borrador', 'Activa', 'Cerrada');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.tipo_calculo_voto AS ENUM ('NOMINAL', 'COEFICIENTE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.tipo_usuario_censo AS ENUM ('propietario', 'delegado');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.estado_acreditacion AS ENUM ('sin_acreditar', 'acreditado', 'pendiente_otp', 'datos_incorrectos');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.origen_voto AS ENUM ('CONFIRMADO', 'ABSTENCION_AUTO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.nivel_soporte AS ENUM ('NORMAL', 'URGENTE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.estado_ticket AS ENUM ('ABIERTO', 'EN_PROCESO', 'CERRADO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.estado_dlq AS ENUM ('pending', 'retrying', 'scheduled_retry', 'resolved', 'discarded', 'manual_review_required');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ══════════════════════════════════════════════════════════════════
-- 3. TABLAS CORE (Frontend + Backend consolidado)
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 3.1 COPROPIEDADES (Base del sistema)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.copropiedades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    nit TEXT,
    direccion TEXT,
    ciudad TEXT DEFAULT 'Colombia',
    telefono_admin TEXT,
    email_admin TEXT,
    logo_url TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.copropiedades IS 'Edificios/conjuntos residenciales. Base del sistema multitenancy.';

-- ──────────────────────────────────────────────────────────────────
-- 3.2 ASAMBLEAS (Eventos principales)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.asambleas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
    nombre_evento TEXT NOT NULL,
    fecha_hora_inicio TIMESTAMPTZ NOT NULL,
    fecha_hora_fin TIMESTAMPTZ,
    estado public.estado_asamblea DEFAULT 'CONVOCADA',
    
    -- Campos del frontend
    nit_copropiedad TEXT,
    admin_nombre TEXT NOT NULL,
    admin_email TEXT NOT NULL,
    admin_telefono TEXT,
    url_documentacion TEXT,
    template_hsm_id TEXT,
    salt_hash TEXT,
    asamblea_uuid UUID DEFAULT gen_random_uuid(),
    
    -- Configuración de quórum
    total_unidades INTEGER DEFAULT 0,
    quorum_minimo_pct NUMERIC(5,2) DEFAULT 50.00,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.asambleas IS 'Eventos de asamblea. Estado controla el flujo: CONVOCADA→EN_SESION→CERRADA';
COMMENT ON COLUMN public.asambleas.salt_hash IS 'Salt para generar códigos de acceso únicos por asamblea';
COMMENT ON COLUMN public.asambleas.template_hsm_id IS 'ID del template de WhatsApp para notificaciones';

-- ──────────────────────────────────────────────────────────────────
-- 3.3 UNIDADES (Propiedades dentro de la copropiedad)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.unidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
    
    -- Identificación
    codigo TEXT NOT NULL, -- Del frontend: código de la unidad
    nombre_unidad TEXT, -- Del backend: nombre para mostrar
    tipo TEXT DEFAULT 'apartamento' CHECK (tipo IN ('apartamento', 'penthouse', 'local_comercial', 'parqueadero', 'deposito', 'oficina')),
    
    -- Propietario
    propietario_nombre TEXT NOT NULL,
    propietario_telefono TEXT,
    propietario_email TEXT,
    celular_propietario TEXT, -- Alias de propietario_telefono para backend
    email_propietario TEXT, -- Alias de propietario_email para backend
    
    -- Participación
    coeficiente NUMERIC(10,4) DEFAULT 1.0000 NOT NULL,
    
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    
    UNIQUE(copropiedad_id, codigo)
);

COMMENT ON TABLE public.unidades IS 'Propiedades dentro de la copropiedad. Maestro de participantes potenciales.';
COMMENT ON COLUMN public.unidades.codigo IS 'Código único de la unidad (ej: "101", "202", "P-15")';
COMMENT ON COLUMN public.unidades.coeficiente IS 'Porcentaje de participación en la asamblea (suma debe ser 100 por copropiedad)';

-- ──────────────────────────────────────────────────────────────────
-- 3.4 PARTICIPANTES_ASAMBLEA (Censo por asamblea)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.participantes_asamblea (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    unidad_id UUID REFERENCES public.unidades(id) ON DELETE SET NULL,
    
    -- Identificación y acceso
    codigo_acceso VARCHAR(5) UNIQUE CHECK (codigo_acceso ~ '^[A-Z0-9]{5}$'),
    telefono_id TEXT, -- Del frontend: para WhatsApp Business API
    telefono_vinculado TEXT, -- Del backend: número verificado en el flujo
    
    -- Datos del participante (desnormalizados para performance)
    nombre_completo TEXT,
    nombre_unidad TEXT,
    coeficiente NUMERIC(10,4) DEFAULT 1.0,
    cedula_propietario TEXT,
    
    -- Tipo de usuario
    tipo_persona public.tipo_usuario_censo DEFAULT 'propietario',
    tipo_usuario TEXT CHECK (tipo_usuario IN ('PROPIETARIO', 'DELEGADO')),
    es_delegado BOOLEAN DEFAULT false,
    
    -- Acreditación digital
    estado_acreditacion public.estado_acreditacion DEFAULT 'sin_acreditar',
    fecha_acreditacion TIMESTAMPTZ,
    
    -- Email verification
    email_acreditacion TEXT,
    email_confirmado BOOLEAN DEFAULT false,
    email_token TEXT UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
    email_token_expires_at TIMESTAMPTZ,
    
    -- SMS/OTP verification
    celular_confirmado BOOLEAN DEFAULT false,
    celular_otp VARCHAR(6),
    celular_otp_expires_at TIMESTAMPTZ,
    celular_intentos_otp INTEGER DEFAULT 0,
    
    -- QR Code
    qr_token TEXT UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
    qr_generado BOOLEAN DEFAULT false,
    qr_generado_at TIMESTAMPTZ,
    qr_invalidado BOOLEAN DEFAULT false,
    qr_escaneado_presencial BOOLEAN DEFAULT false,
    
    -- Delegación
    bloqueado_por_delegacion BOOLEAN DEFAULT false,
    delegacion_tipo TEXT CHECK (delegacion_tipo IN ('DIGITAL', 'PRESENCIAL')),
    delegacion_pendiente BOOLEAN DEFAULT false,
    delegado_nombre TEXT,
    delegado_telefono TEXT,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.participantes_asamblea IS 'Censo de participantes por asamblea. Une unidades con flujo de acreditación.';
COMMENT ON COLUMN public.participantes_asamblea.codigo_acceso IS 'Código único de 5 caracteres para vincular WhatsApp';
COMMENT ON COLUMN public.participantes_asamblea.estado_acreditacion IS 'sin_acreditar → pendiente_otp → acreditado (o datos_incorrectos)';
COMMENT ON COLUMN public.participantes_asamblea.bloqueado_por_delegacion IS 'TRUE cuando el propietario delegó su voto';

CREATE INDEX IF NOT EXISTS idx_participantes_asamblea_id ON public.participantes_asamblea(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_participantes_unidad_id ON public.participantes_asamblea(unidad_id);
CREATE INDEX IF NOT EXISTS idx_participantes_telefono ON public.participantes_asamblea(telefono_vinculado) WHERE telefono_vinculado IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_participantes_codigo ON public.participantes_asamblea(codigo_acceso) WHERE codigo_acceso IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_participantes_qr_token ON public.participantes_asamblea(qr_token) WHERE qr_token IS NOT NULL;

-- ──────────────────────────────────────────────────────────────────
-- 3.5 PREGUNTAS (Ítems de votación)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.preguntas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    
    -- Contenido
    texto TEXT NOT NULL,
    descripcion TEXT,
    opciones_json JSONB DEFAULT '["SI", "NO", "ABSTENCION"]'::jsonb,
    
    -- Configuración
    orden INTEGER DEFAULT 0,
    ronda_numero INTEGER DEFAULT 1,
    tipo_calculo public.tipo_calculo_voto DEFAULT 'NOMINAL',
    duracion_minutos INTEGER,
    
    -- Estado y timing
    estado public.estado_pregunta DEFAULT 'Borrador',
    fecha_apertura TIMESTAMPTZ,
    fecha_cierre_ronda TIMESTAMPTZ,
    
    -- Visibilidad
    visible_en_proyeccion BOOLEAN DEFAULT true,
    
    creado_por TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.preguntas IS 'Preguntas/puntos de votación. Flujo: Borrador→Activa→Cerrada';
COMMENT ON COLUMN public.preguntas.tipo_calculo IS 'NOMINAL: 1 voto=1 / COEFICIENTE: voto ponderado por coeficiente';
COMMENT ON COLUMN public.preguntas.opciones_json IS 'Array JSON de opciones de voto (default SI/NO/ABSTENCION)';

CREATE INDEX IF NOT EXISTS idx_preguntas_asamblea ON public.preguntas(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_preguntas_orden ON public.preguntas(asamblea_id, orden);
CREATE INDEX IF NOT EXISTS idx_preguntas_estado ON public.preguntas(estado) WHERE estado = 'Activa';

-- ──────────────────────────────────────────────────────────────────
-- 3.6 REGISTRO_VOTOS (Registro inmutable de votos)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.registro_votos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voto_uuid UUID UNIQUE DEFAULT gen_random_uuid(),
    pregunta_id UUID NOT NULL REFERENCES public.preguntas(id) ON DELETE CASCADE,
    participante_id UUID NOT NULL REFERENCES public.participantes_asamblea(id) ON DELETE CASCADE,
    
    -- Voto
    valor_voto TEXT NOT NULL CHECK (valor_voto IN ('SI', 'NO', 'ABSTENCION')),
    peso_aplicado NUMERIC(10,4) DEFAULT 1.0,
    coeficiente_momento NUMERIC(10,4),
    tipo_calculo TEXT,
    
    -- Trazabilidad
    origen_voto public.origen_voto DEFAULT 'CONFIRMADO',
    es_abstencion_automatica BOOLEAN DEFAULT false,
    hash_seguridad TEXT,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    
    UNIQUE(pregunta_id, participante_id)
);

COMMENT ON TABLE public.registro_votos IS 'Registro inmutable de votos. UN voto por participante por pregunta.';
COMMENT ON COLUMN public.registro_votos.voto_uuid IS 'UUID público del voto (para auditoría sin exponer participante_id)';
COMMENT ON COLUMN public.registro_votos.origen_voto IS 'CONFIRMADO: votación explícita / ABSTENCION_AUTO: generada al cerrar';
COMMENT ON COLUMN public.registro_votos.hash_seguridad IS 'SHA256 para verificar integridad del voto';

CREATE INDEX IF NOT EXISTS idx_votos_pregunta ON public.registro_votos(pregunta_id);
CREATE INDEX IF NOT EXISTS idx_votos_participante ON public.registro_votos(participante_id);
CREATE INDEX IF NOT EXISTS idx_votos_valor ON public.registro_votos(pregunta_id, valor_voto);

-- ──────────────────────────────────────────────────────────────────
-- 3.7 DELEGACIONES (Poderes de representación)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.delegaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    
    -- Propietario que delega
    propietario_participante_id UUID NOT NULL REFERENCES public.participantes_asamblea(id) ON DELETE CASCADE,
    
    -- Delegado
    delegado_participante_id UUID REFERENCES public.participantes_asamblea(id) ON DELETE SET NULL,
    nombre_delegado TEXT,
    cedula_delegado TEXT,
    correo_delegado TEXT,
    celular_delegado TEXT,
    
    -- Información de delegación
    cupo INTEGER, -- Número de unidades que representa
    coeficiente NUMERIC(10,4), -- Coeficiente acumulado
    
    -- Tipo y estado
    tipo TEXT CHECK (tipo IN ('DIGITAL', 'PRESENCIAL')),
    estado TEXT DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'CONFIRMADO', 'RECHAZADO')),
    
    -- Gestión administrativa
    documento_enviado_at TIMESTAMPTZ,
    documento_confirmado_at TIMESTAMPTZ,
    notas_admin TEXT,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.delegaciones IS 'Poderes de representación. DIGITAL: flujo automatizado / PRESENCIAL: validación manual';
COMMENT ON COLUMN public.delegaciones.cupo IS 'Contador de unidades que este delegado representa';

CREATE INDEX IF NOT EXISTS idx_delegaciones_asamblea ON public.delegaciones(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_delegaciones_estado ON public.delegaciones(estado);
CREATE INDEX IF NOT EXISTS idx_delegaciones_propietario ON public.delegaciones(propietario_participante_id);

-- ══════════════════════════════════════════════════════════════════
-- 4. TABLAS DE BACKEND (WhatsApp/VERA/n8n)
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 4.1 SESIONES_ACTIVAS (Estado de conversaciones WhatsApp)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.sesiones_activas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participante_id UUID UNIQUE NOT NULL REFERENCES public.participantes_asamblea(id) ON DELETE CASCADE,
    telefono TEXT NOT NULL,
    
    -- Estado de sesión
    fecha_ultimo_acceso TIMESTAMPTZ DEFAULT now(),
    var_acceso_valido BOOLEAN DEFAULT true,
    primera_vez BOOLEAN DEFAULT true,
    
    -- Habeas data (RGPD)
    habeas_data_aceptado BOOLEAN DEFAULT false,
    habeas_data_timestamp TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.sesiones_activas IS 'Estado de sesiones WhatsApp. Expira después de 25 días sin acceso.';
COMMENT ON COLUMN public.sesiones_activas.habeas_data_aceptado IS 'Consentimiento Ley 1581/2012 Colombia';

CREATE INDEX IF NOT EXISTS idx_sesiones_telefono ON public.sesiones_activas(telefono);
CREATE INDEX IF NOT EXISTS idx_sesiones_validas ON public.sesiones_activas(fecha_ultimo_acceso) 
    WHERE var_acceso_valido = true;

-- ──────────────────────────────────────────────────────────────────
-- 4.2 MESSAGE_QUEUE (Cola de mensajes WhatsApp)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.message_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telefono TEXT NOT NULL,
    
    -- Contenido
    mensaje TEXT,
    tipo_mensaje TEXT DEFAULT 'text',
    audio_id TEXT,
    audio_transcrito TEXT,
    message_id TEXT UNIQUE,
    nombre_contacto TEXT,
    timestamp_origen BIGINT,
    
    -- Estado de procesamiento
    estado TEXT DEFAULT 'pending' CHECK (estado IN ('pending', 'processing', 'done', 'error')),
    intento INTEGER DEFAULT 0,
    error_msg TEXT,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    procesado_at TIMESTAMPTZ
);

COMMENT ON TABLE public.message_queue IS 'Cola FIFO de mensajes entrantes de WhatsApp para procesamiento por n8n';

CREATE INDEX IF NOT EXISTS idx_queue_estado ON public.message_queue(estado, created_at);
CREATE INDEX IF NOT EXISTS idx_queue_telefono ON public.message_queue(telefono);

-- ──────────────────────────────────────────────────────────────────
-- 4.3 DEAD_LETTER_QUEUE (Mensajes fallidos)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.dead_letter_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id TEXT,
    telefono TEXT,
    
    -- Payload original
    payload_json JSONB NOT NULL,
    
    -- Error tracking
    error_type TEXT,
    error_message TEXT,
    error_stack TEXT,
    
    -- Retry logic
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 5,
    context_json JSONB DEFAULT '{}'::jsonb,
    
    -- Estado
    status public.estado_dlq DEFAULT 'pending',
    scheduled_retry_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.dead_letter_queue IS 'Dead Letter Queue para mensajes fallidos con retry automático';

CREATE INDEX IF NOT EXISTS idx_dlq_status ON public.dead_letter_queue(status, scheduled_retry_at);

-- ──────────────────────────────────────────────────────────────────
-- 4.4 CONVERSATIONS_HISTORY (Historial de chat para RAG)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.conversations_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telefono TEXT NOT NULL,
    participante_id UUID REFERENCES public.participantes_asamblea(id) ON DELETE SET NULL,
    
    -- Contenido
    mensaje_usuario TEXT NOT NULL,
    respuesta_vera TEXT NOT NULL,
    intencion TEXT,
    
    -- Embeddings para búsqueda semántica
    embedding vector(1536),
    
    -- Metadata LLM
    tokens_usados INTEGER,
    modelo_llm TEXT,
    
    created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.conversations_history IS 'Historial completo de conversaciones para análisis y RAG';
COMMENT ON COLUMN public.conversations_history.embedding IS 'Vector embedding para búsqueda semántica de conversaciones similares';

CREATE INDEX IF NOT EXISTS idx_conversations_telefono ON public.conversations_history(telefono);
CREATE INDEX IF NOT EXISTS idx_conversations_participante ON public.conversations_history(participante_id) 
    WHERE participante_id IS NOT NULL;

-- Índice HNSW para búsqueda vectorial (embeddings)
CREATE INDEX IF NOT EXISTS idx_conversations_embedding ON public.conversations_history 
    USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);

-- ──────────────────────────────────────────────────────────────────
-- 4.5 DOCUMENTOS_ASAMBLEA (RAG de documentos)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.documentos_asamblea (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asamblea_id UUID NOT NULL REFERENCES public.asambleas(id) ON DELETE CASCADE,
    
    -- Metadata
    tipo_documento TEXT CHECK (tipo_documento IN ('agenda', 'presupuesto', 'reglamento', 'acta_anterior', 'convocatoria', 'otro')),
    titulo TEXT NOT NULL,
    url_publica TEXT,
    
    -- Contenido indexado
    contenido TEXT NOT NULL,
    contenido_texto TEXT, -- Versión limpia para búsqueda
    embedding vector(1536),
    metadata_json JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.documentos_asamblea IS 'Documentos de la asamblea vectorizados para RAG (VERA puede consultarlos)';

CREATE INDEX IF NOT EXISTS idx_docs_asamblea ON public.documentos_asamblea(asamblea_id);
CREATE INDEX IF NOT EXISTS idx_docs_tipo ON public.documentos_asamblea(tipo_documento);
CREATE INDEX IF NOT EXISTS idx_docs_embedding ON public.documentos_asamblea 
    USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);

-- ──────────────────────────────────────────────────────────────────
-- 4.6 USER_LOCKS (Control de concurrencia de mensajes)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_locks (
    telefono TEXT PRIMARY KEY,
    locked BOOLEAN DEFAULT false,
    locked_at TIMESTAMPTZ,
    queue_item_id UUID,
    expires_at TIMESTAMPTZ
);

COMMENT ON TABLE public.user_locks IS 'Locks distribuidos por usuario para evitar procesamiento concurrente de mensajes';

CREATE INDEX IF NOT EXISTS idx_locks_expires ON public.user_locks(expires_at) WHERE locked = true;

-- ══════════════════════════════════════════════════════════════════
-- 5. TABLAS DE GESTIÓN Y AUDITORÍA
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 5.1 SOPORTE_TICKETS (Sistema de tickets)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.soporte_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    telefono TEXT,
    participante_id UUID REFERENCES public.participantes_asamblea(id) ON DELETE SET NULL,
    asamblea_id UUID REFERENCES public.asambleas(id) ON DELETE SET NULL,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    
    -- Ticket info (compatible con frontend)
    asunto TEXT NOT NULL,
    descripcion TEXT,
    prioridad TEXT DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta')),
    estado TEXT DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_proceso', 'cerrado')),
    
    -- Asignación
    asignado_a TEXT,
    notas_internas TEXT,
    
    -- Resolución
    resuelto_por TEXT,
    cerrado_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.soporte_tickets IS 'Tickets de soporte escalados desde VERA o generados por admin';

CREATE INDEX IF NOT EXISTS idx_tickets_estado ON public.soporte_tickets(estado);
CREATE INDEX IF NOT EXISTS idx_tickets_copropiedad ON public.soporte_tickets(copropiedad_id);

-- ──────────────────────────────────────────────────────────────────
-- 5.2 AUDIT_LOGS (Auditoría completa del sistema)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Acción
    accion TEXT NOT NULL,
    entidad TEXT,
    entidad_id UUID,
    
    -- Contexto
    asamblea_id UUID,
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    participante_id UUID,
    usuario_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    telefono TEXT,
    
    -- Datos
    datos_json JSONB DEFAULT '{}'::jsonb,
    
    -- Tracking
    ip_origen TEXT,
    user_agent TEXT,
    nivel TEXT DEFAULT 'INFO' CHECK (nivel IN ('INFO', 'WARNING', 'ERROR', 'CRITICAL')),
    
    created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.audit_logs IS 'Log unificado de auditoría para panel web + backend WhatsApp';
COMMENT ON COLUMN public.audit_logs.usuario_id IS 'UUID del usuario del panel que generó la acción. NULL si fue generado por n8n/VERA';
COMMENT ON COLUMN public.audit_logs.nivel IS 'INFO=operación normal | WARNING=acción sensible | ERROR=fallo | CRITICAL=brecha de seguridad';

CREATE INDEX IF NOT EXISTS idx_audit_accion ON public.audit_logs(accion);
CREATE INDEX IF NOT EXISTS idx_audit_asamblea ON public.audit_logs(asamblea_id) WHERE asamblea_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_copropiedad ON public.audit_logs(copropiedad_id) WHERE copropiedad_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_user ON public.audit_logs(usuario_id) WHERE usuario_id IS NOT NULL;

-- ══════════════════════════════════════════════════════════════════
-- 6. TABLAS DE AUTENTICACIÓN Y ROLES (Panel Web)
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 6.1 USER_PROFILES (Perfiles de usuarios del panel)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    nombre_completo TEXT,
    telefono TEXT,
    cargo TEXT,
    avatar_url TEXT,
    
    -- Rol y permisos
    rol TEXT DEFAULT 'admin' CHECK (rol IN ('super_admin', 'admin', 'viewer')),
    copropiedad_id UUID REFERENCES public.copropiedades(id) ON DELETE SET NULL,
    
    -- Onboarding
    onboarding_completado BOOLEAN DEFAULT false,
    invitado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.user_profiles IS 'Perfiles de usuarios del panel web. Extiende auth.users con rol y copropiedad asignada';
COMMENT ON COLUMN public.user_profiles.rol IS 'super_admin: gestión técnica global | admin: administrador de su copropiedad | viewer: solo lectura';
COMMENT ON COLUMN public.user_profiles.onboarding_completado IS 'false = el admin aún no completó el wizard de 3 pasos';

CREATE INDEX IF NOT EXISTS idx_profiles_copropiedad ON public.user_profiles(copropiedad_id) WHERE copropiedad_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_rol ON public.user_profiles(rol);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.user_profiles(email);

-- ──────────────────────────────────────────────────────────────────
-- 6.2 INVITATIONS (Invitaciones de administradores)
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token UUID UNIQUE DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    rol public.app_role DEFAULT 'admin',
    copropiedad_id UUID NOT NULL REFERENCES public.copropiedades(id) ON DELETE CASCADE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Estado
    used BOOLEAN DEFAULT false,
    used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (now() + interval '7 days'),
    
    created_at TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE public.invitations IS 'Invitaciones pendientes para nuevos administradores';

CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token) WHERE used = false;
CREATE INDEX IF NOT EXISTS idx_invitations_email ON public.invitations(email);

-- ══════════════════════════════════════════════════════════════════
-- 7. VISTAS MATERIALIZADAS Y VISTAS
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 7.1 PREGUNTAS_CON_RESULTADOS (Vista en tiempo real para proyección)
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW public.preguntas_con_resultados AS
SELECT 
    p.id AS pregunta_id,
    p.asamblea_id,
    p.texto,
    p.estado,
    p.tipo_calculo,
    p.opciones_json,
    p.fecha_apertura,
    p.fecha_cierre_ronda,
    p.orden,
    p.visible_en_proyeccion,
    
    -- Conteo de votos por opción
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'SI' THEN 1 ELSE 0 END), 0)::INTEGER AS votos_si,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'NO' THEN 1 ELSE 0 END), 0)::INTEGER AS votos_no,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'ABSTENCION' THEN 1 ELSE 0 END), 0)::INTEGER AS votos_abstencion,
    COUNT(rv.id)::INTEGER AS total_votos,
    
    -- Peso (coeficiente)
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'SI' THEN rv.peso_aplicado ELSE 0 END), 0) AS peso_si,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'NO' THEN rv.peso_aplicado ELSE 0 END), 0) AS peso_no,
    COALESCE(SUM(CASE WHEN rv.valor_voto = 'ABSTENCION' THEN rv.peso_aplicado ELSE 0 END), 0) AS peso_abstencion,
    COALESCE(SUM(rv.peso_aplicado), 0) AS peso_total,
    
    -- Tiempo restante (para proyección)
    CASE 
        WHEN p.fecha_cierre_ronda IS NULL OR p.estado != 'Activa' THEN 0
        ELSE GREATEST(0, EXTRACT(EPOCH FROM (p.fecha_cierre_ronda - NOW())))::INTEGER
    END AS segundos_restantes,
    
    -- Info de asamblea
    a.nombre_evento AS nombre_asamblea,
    c.nombre AS nombre_edificio,
    c.id AS copropiedad_id
    
FROM public.preguntas p
JOIN public.asambleas a ON p.asamblea_id = a.id
JOIN public.copropiedades c ON a.copropiedad_id = c.id
LEFT JOIN public.registro_votos rv ON p.id = rv.pregunta_id
GROUP BY p.id, p.asamblea_id, p.texto, p.estado, p.tipo_calculo, p.opciones_json, 
         p.fecha_apertura, p.fecha_cierre_ronda, p.orden, p.visible_en_proyeccion,
         a.nombre_evento, c.nombre, c.id;

COMMENT ON VIEW public.preguntas_con_resultados IS 'Vista en tiempo real de preguntas con resultados agregados. Usada por proyección pública.';

-- ──────────────────────────────────────────────────────────────────
-- 7.2 CONTEXTO_USUARIO (Vista para VERA AI Agent)
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW public.contexto_usuario AS
SELECT
    sa.id AS sesion_id,
    sa.telefono,
    sa.var_acceso_valido AS sesion_valida,
    sa.primera_vez,
    sa.habeas_data_aceptado,
    sa.fecha_ultimo_acceso,
    
    TRUE AS numero_en_base,
    
    pa.id AS participante_id,
    pa.codigo_acceso,
    pa.tipo_persona AS tipo_usuario,
    pa.es_delegado,
    pa.estado_acreditacion,
    pa.bloqueado_por_delegacion AS propietario_bloqueado,
    pa.delegacion_tipo,
    pa.delegacion_pendiente,
    pa.qr_generado,
    pa.qr_generado_at,
    pa.qr_escaneado_presencial AS qr_escaneado,
    pa.qr_token,
    pa.cedula_propietario,
    pa.telefono_vinculado,
    
    u.nombre_unidad,
    u.propietario_nombre AS nombre_usuario,
    u.coeficiente,
    u.email_propietario AS correo_registrado,
    u.celular_propietario,
    
    -- Datos faltantes (array dinámico)
    ARRAY_REMOVE(ARRAY[
        CASE WHEN u.propietario_nombre IS NULL OR u.propietario_nombre = '' THEN 'nombre' END,
        CASE WHEN pa.cedula_propietario IS NULL OR pa.cedula_propietario = '' THEN 'cedula' END,
        CASE WHEN u.email_propietario IS NULL OR u.email_propietario = '' THEN 'correo' END
    ], NULL) AS datos_faltantes,
    
    a.id AS asamblea_id,
    a.nombre_evento AS nombre_asamblea,
    a.fecha_hora_inicio AS fecha_asamblea,
    a.estado AS estado_asamblea,
    a.url_documentacion,
    a.total_unidades,
    
    c.id AS copropiedad_id,
    c.nombre AS nombre_edificio,
    c.email_admin AS correo_admin
    
FROM public.sesiones_activas sa
JOIN public.participantes_asamblea pa ON pa.id = sa.participante_id
JOIN public.unidades u ON u.id = pa.unidad_id
JOIN public.asambleas a ON a.id = pa.asamblea_id
JOIN public.copropiedades c ON c.id = a.copropiedad_id
WHERE sa.var_acceso_valido = true 
  AND sa.fecha_ultimo_acceso > NOW() - INTERVAL '25 days';

COMMENT ON VIEW public.contexto_usuario IS 'Contexto completo del usuario para el System Prompt de VERA. Expira a los 25 días.';

-- ──────────────────────────────────────────────────────────────────
-- 7.3 RESULTADOS_PREGUNTA (Agregación de resultados)
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW public.resultados_pregunta AS
SELECT
    p.id AS pregunta_id,
    p.asamblea_id,
    p.texto,
    p.tipo_calculo,
    p.estado,
    p.fecha_apertura,
    p.fecha_cierre_ronda,
    p.opciones_json,
    p.visible_en_proyeccion,
    
    rv.valor_voto,
    COUNT(rv.id) AS cantidad_votos,
    SUM(rv.peso_aplicado) AS peso_total,
    ROUND((SUM(rv.peso_aplicado) * 100.0 / NULLIF(SUM(SUM(rv.peso_aplicado)) OVER (PARTITION BY p.id), 0)), 2) AS porcentaje
    
FROM public.preguntas p
LEFT JOIN public.registro_votos rv ON rv.pregunta_id = p.id
GROUP BY p.id, p.asamblea_id, p.texto, p.tipo_calculo, p.estado, 
         p.fecha_apertura, p.fecha_cierre_ronda, p.opciones_json, 
         p.visible_en_proyeccion, rv.valor_voto;

COMMENT ON VIEW public.resultados_pregunta IS 'Resultados agregados por opción de voto. Para análisis detallado.';

-- ══════════════════════════════════════════════════════════════════
-- 8. FUNCIONES RPC (Remote Procedure Calls)
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 8.1 get_my_profile() - Obtener perfil del usuario autenticado
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'user_id', up.id,
        'email', up.email,
        'nombre_completo', up.nombre_completo,
        'telefono', up.telefono,
        'cargo', up.cargo,
        'rol', up.rol,
        'copropiedad_id', up.copropiedad_id,
        'copropiedad_nombre', c.nombre,
        'onboarding_completado', up.onboarding_completado,
        'activo', up.activo,
        'avatar_url', up.avatar_url
    )
    INTO v_result
    FROM public.user_profiles up
    LEFT JOIN public.copropiedades c ON c.id = up.copropiedad_id
    WHERE up.id = auth.uid();
    
    RETURN v_result;
END;
$$;

COMMENT ON FUNCTION public.get_my_profile() IS 'Retorna el perfil completo del usuario autenticado';

-- ──────────────────────────────────────────────────────────────────
-- 8.2 has_role() - Verificar rol de usuario
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.has_role(
    user_id UUID,
    required_role public.app_role
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.user_profiles 
        WHERE id = user_id 
          AND rol::text = required_role::text
          AND activo = true
    );
END;
$$;

COMMENT ON FUNCTION public.has_role(UUID, app_role) IS 'Verifica si el usuario tiene un rol específico. Usado en RLS policies.';

-- ──────────────────────────────────────────────────────────────────
-- 8.3 complete_onboarding() - Completar wizard de onboarding
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.complete_onboarding(
    p_nombre_completo TEXT,
    p_telefono TEXT DEFAULT NULL,
    p_cargo TEXT DEFAULT NULL,
    p_copropiedad_nit TEXT DEFAULT NULL,
    p_copropiedad_direccion TEXT DEFAULT NULL,
    p_copropiedad_email_contacto TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_copropiedad_id UUID;
BEGIN
    v_user_id := auth.uid();
    
    -- Obtener copropiedad del usuario
    SELECT copropiedad_id INTO v_copropiedad_id
    FROM public.user_profiles
    WHERE id = v_user_id;
    
    -- Actualizar perfil de usuario
    UPDATE public.user_profiles
    SET 
        nombre_completo = p_nombre_completo,
        telefono = p_telefono,
        cargo = p_cargo,
        onboarding_completado = true,
        updated_at = NOW()
    WHERE id = v_user_id;
    
    -- Actualizar copropiedad si se proporcionaron datos
    IF v_copropiedad_id IS NOT NULL THEN
        UPDATE public.copropiedades
        SET 
            nit = COALESCE(p_copropiedad_nit, nit),
            direccion = COALESCE(p_copropiedad_direccion, direccion),
            email_admin = COALESCE(p_copropiedad_email_contacto, email_admin),
            updated_at = NOW()
        WHERE id = v_copropiedad_id;
    END IF;
    
    -- Registrar en audit log
    INSERT INTO public.audit_logs (accion, usuario_id, copropiedad_id, datos_json)
    VALUES (
        'ONBOARDING_DONE',
        v_user_id,
        v_copropiedad_id,
        json_build_object(
            'nombre', p_nombre_completo,
            'cargo', p_cargo
        )
    );
    
    RETURN json_build_object('success', true);
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 8.4 create_invitation() - Crear invitación para nuevo admin
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.create_invitation(
    p_email TEXT,
    p_rol public.app_role,
    p_copropiedad_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_token UUID;
    v_invitation_id UUID;
BEGIN
    -- Solo super_admin puede crear invitaciones
    IF NOT public.has_role(auth.uid(), 'super_admin') THEN
        RETURN json_build_object('error', 'No autorizado');
    END IF;
    
    -- Crear invitación
    INSERT INTO public.invitations (email, rol, copropiedad_id, created_by)
    VALUES (p_email, p_rol, p_copropiedad_id, auth.uid())
    RETURNING token, id INTO v_token, v_invitation_id;
    
    -- Registrar en audit log
    INSERT INTO public.audit_logs (accion, usuario_id, copropiedad_id, datos_json)
    VALUES (
        'INVITE_ADMIN',
        auth.uid(),
        p_copropiedad_id,
        json_build_object(
            'email', p_email,
            'rol', p_rol,
            'invitation_id', v_invitation_id
        )
    );
    
    RETURN json_build_object(
        'ok', true,
        'token', v_token,
        'invitation_id', v_invitation_id
    );
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 8.5 validate_invitation_token() - Validar token de invitación
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.validate_invitation_token(p_token UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'valid', true,
        'email', i.email,
        'rol', i.rol,
        'copropiedad_id', i.copropiedad_id,
        'copropiedad_nombre', c.nombre
    )
    INTO v_result
    FROM public.invitations i
    JOIN public.copropiedades c ON c.id = i.copropiedad_id
    WHERE i.token = p_token
      AND i.used = false
      AND i.expires_at > NOW();
    
    IF v_result IS NULL THEN
        RETURN json_build_object('valid', false, 'error', 'Token inválido o expirado');
    END IF;
    
    RETURN v_result;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 8.6 accept_invitation() - Aceptar invitación
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.accept_invitation(
    p_token UUID,
    p_nombre_completo TEXT,
    p_telefono TEXT DEFAULT NULL,
    p_cargo TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_invitation RECORD;
BEGIN
    -- Validar token
    SELECT * INTO v_invitation
    FROM public.invitations
    WHERE token = p_token
      AND used = false
      AND expires_at > NOW();
    
    IF v_invitation IS NULL THEN
        RETURN json_build_object('ok', false, 'error', 'Token inválido o expirado');
    END IF;
    
    -- Marcar invitación como usada
    UPDATE public.invitations
    SET used = true, used_at = NOW()
    WHERE id = v_invitation.id;
    
    -- Actualizar perfil de usuario
    UPDATE public.user_profiles
    SET 
        nombre_completo = p_nombre_completo,
        telefono = p_telefono,
        cargo = p_cargo,
        rol = v_invitation.rol::text,
        copropiedad_id = v_invitation.copropiedad_id,
        onboarding_completado = true, -- Frontend ya recopila datos en AcceptInvitation
        invitado_por = v_invitation.created_by,
        updated_at = NOW()
    WHERE id = auth.uid();
    
    RETURN json_build_object('ok', true);
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 8.7 list_admins() - Listar todos los administradores (solo super_admin)
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.list_admins()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    nombre_completo TEXT,
    rol TEXT,
    copropiedad_id UUID,
    copropiedad_nombre TEXT,
    onboarding_completado BOOLEAN,
    activo BOOLEAN,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Solo super_admin puede listar
    IF NOT public.has_role(auth.uid(), 'super_admin') THEN
        RAISE EXCEPTION 'No autorizado';
    END IF;
    
    RETURN QUERY
    SELECT 
        up.id,
        up.email,
        up.nombre_completo,
        up.rol,
        up.copropiedad_id,
        c.nombre,
        up.onboarding_completado,
        up.activo,
        up.created_at
    FROM public.user_profiles up
    LEFT JOIN public.copropiedades c ON c.id = up.copropiedad_id
    ORDER BY up.created_at DESC;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 8.8 cerrar_ronda_con_abstenciones() - Cierre automático con abstenciones
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.cerrar_ronda_con_abstenciones(p_pregunta_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_asamblea_id UUID;
    v_tipo_calculo TEXT;
    v_participante RECORD;
    v_count INTEGER := 0;
BEGIN
    -- Obtener info de la pregunta
    SELECT asamblea_id, tipo_calculo::text
    INTO v_asamblea_id, v_tipo_calculo
    FROM public.preguntas
    WHERE id = p_pregunta_id;
    
    -- Insertar abstenciones automáticas para quienes no votaron
    FOR v_participante IN (
        SELECT 
            pa.id,
            pa.coeficiente
        FROM public.participantes_asamblea pa
        WHERE pa.asamblea_id = v_asamblea_id
          AND pa.qr_escaneado_presencial = true
          AND pa.bloqueado_por_delegacion = false
          AND NOT EXISTS (
              SELECT 1 
              FROM public.registro_votos rv 
              WHERE rv.pregunta_id = p_pregunta_id 
                AND rv.participante_id = pa.id
          )
    ) LOOP
        INSERT INTO public.registro_votos (
            pregunta_id,
            participante_id,
            valor_voto,
            peso_aplicado,
            coeficiente_momento,
            tipo_calculo,
            origen_voto,
            es_abstencion_automatica
        ) VALUES (
            p_pregunta_id,
            v_participante.id,
            'ABSTENCION',
            CASE 
                WHEN v_tipo_calculo = 'COEFICIENTE' THEN v_participante.coeficiente
                ELSE 1.0
            END,
            v_participante.coeficiente,
            v_tipo_calculo,
            'ABSTENCION_AUTO',
            true
        );
        
        v_count := v_count + 1;
    END LOOP;
    
    -- Cerrar la pregunta
    UPDATE public.preguntas
    SET 
        estado = 'Cerrada',
        fecha_cierre_ronda = NOW(),
        updated_at = NOW()
    WHERE id = p_pregunta_id;
    
    -- Registrar en audit log
    INSERT INTO public.audit_logs (accion, usuario_id, asamblea_id, entidad, entidad_id, datos_json)
    VALUES (
        'PREGUNTA_CERRAR',
        auth.uid(),
        v_asamblea_id,
        'preguntas',
        p_pregunta_id,
        json_build_object('abstenciones_auto', v_count)
    );
    
    RETURN json_build_object(
        'success', true,
        'abstenciones_generadas', v_count
    );
END;
$$;

-- ══════════════════════════════════════════════════════════════════
-- 9. FUNCIONES BACKEND (WhatsApp/VERA/n8n)
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 9.1 adquirir_lock() - Sistema de locks distribuidos
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.adquirir_lock(
    p_telefono TEXT,
    p_queue_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_locked BOOLEAN;
    v_expires_at TIMESTAMPTZ;
BEGIN
    -- Intentar adquirir lock
    INSERT INTO public.user_locks (telefono, locked, locked_at, queue_item_id, expires_at)
    VALUES (p_telefono, true, NOW(), p_queue_id, NOW() + INTERVAL '2 minutes')
    ON CONFLICT (telefono) DO UPDATE
    SET 
        locked = CASE
            WHEN user_locks.expires_at < NOW() THEN true
            WHEN user_locks.locked = false THEN true
            ELSE user_locks.locked
        END,
        locked_at = CASE
            WHEN user_locks.expires_at < NOW() THEN NOW()
            WHEN user_locks.locked = false THEN NOW()
            ELSE user_locks.locked_at
        END,
        queue_item_id = CASE
            WHEN user_locks.expires_at < NOW() THEN p_queue_id
            WHEN user_locks.locked = false THEN p_queue_id
            ELSE user_locks.queue_item_id
        END,
        expires_at = CASE
            WHEN user_locks.expires_at < NOW() THEN NOW() + INTERVAL '2 minutes'
            WHEN user_locks.locked = false THEN NOW() + INTERVAL '2 minutes'
            ELSE user_locks.expires_at
        END
    RETURNING locked, expires_at INTO v_locked, v_expires_at;
    
    -- Verificar si somos el dueño del lock
    SELECT locked INTO v_locked
    FROM public.user_locks
    WHERE telefono = p_telefono
      AND queue_item_id = p_queue_id
      AND locked = true
      AND expires_at > NOW();
    
    RETURN COALESCE(v_locked, false);
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 9.2 liberar_lock() - Liberar lock de usuario
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.liberar_lock(p_telefono TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.user_locks
    SET locked = false,
        locked_at = NULL,
        queue_item_id = NULL,
        expires_at = NULL
    WHERE telefono = p_telefono;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 9.3 siguiente_mensaje_pendiente() - Obtener siguiente mensaje a procesar
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.siguiente_mensaje_pendiente(p_telefono TEXT)
RETURNS TABLE (
    id UUID,
    telefono TEXT,
    mensaje TEXT,
    tipo_mensaje TEXT,
    audio_id TEXT,
    nombre_contacto TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        mq.id,
        mq.telefono,
        mq.mensaje,
        mq.tipo_mensaje,
        mq.audio_id,
        mq.nombre_contacto
    FROM public.message_queue mq
    WHERE mq.telefono = p_telefono
      AND mq.estado = 'pending'
    ORDER BY mq.created_at
    LIMIT 1
    FOR UPDATE SKIP LOCKED;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 9.4 buscar_participante_por_telefono() - Buscar contexto de usuario
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.buscar_participante_por_telefono(p_telefono TEXT)
RETURNS TABLE (
    participante_id UUID,
    asamblea_id UUID,
    nombre_usuario TEXT,
    nombre_unidad TEXT,
    coeficiente NUMERIC,
    correo_registrado TEXT,
    celular_propietario TEXT,
    nombre_asamblea TEXT,
    estado_asamblea TEXT,
    nombre_edificio TEXT,
    correo_admin TEXT,
    bloqueado_por_delegacion BOOLEAN,
    es_delegado BOOLEAN,
    estado_acreditacion TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pa.id,
        pa.asamblea_id,
        u.propietario_nombre,
        u.nombre_unidad,
        pa.coeficiente,
        u.email_propietario,
        u.celular_propietario,
        a.nombre_evento,
        a.estado::text,
        c.nombre,
        c.email_admin,
        pa.bloqueado_por_delegacion,
        pa.es_delegado,
        pa.estado_acreditacion::text
    FROM public.participantes_asamblea pa
    JOIN public.unidades u ON u.id = pa.unidad_id
    JOIN public.asambleas a ON a.id = pa.asamblea_id
    JOIN public.copropiedades c ON c.id = a.copropiedad_id
    WHERE (pa.telefono_vinculado = p_telefono OR u.celular_propietario = p_telefono)
      AND a.estado IN ('CONVOCADA', 'EN_SESION')
    ORDER BY a.fecha_hora_inicio DESC
    LIMIT 1;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 9.5 buscar_conversaciones_similares() - RAG de conversaciones
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.buscar_conversaciones_similares(
    query_embedding vector(1536),
    telefono_filter TEXT,
    match_threshold FLOAT DEFAULT 0.7,
    match_count INT DEFAULT 5
)
RETURNS TABLE (
    mensaje_usuario TEXT,
    respuesta_vera TEXT,
    similitud FLOAT,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ch.mensaje_usuario,
        ch.respuesta_vera,
        1 - (ch.embedding <=> query_embedding) AS similitud,
        ch.created_at
    FROM public.conversations_history ch
    WHERE ch.telefono = telefono_filter
      AND ch.embedding IS NOT NULL
      AND 1 - (ch.embedding <=> query_embedding) > match_threshold
    ORDER BY ch.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 9.6 buscar_documentos() - RAG de documentos de asamblea
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.buscar_documentos(
    query_embedding vector(1536),
    asamblea_filter UUID,
    match_threshold FLOAT DEFAULT 0.7,
    match_count INT DEFAULT 3
)
RETURNS TABLE (
    id UUID,
    tipo_documento TEXT,
    titulo TEXT,
    contenido TEXT,
    similitud FLOAT,
    metadata_json JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        da.id,
        da.tipo_documento,
        da.titulo,
        da.contenido,
        1 - (da.embedding <=> query_embedding) AS similitud,
        da.metadata_json
    FROM public.documentos_asamblea da
    WHERE da.asamblea_id = asamblea_filter
      AND da.embedding IS NOT NULL
      AND 1 - (da.embedding <=> query_embedding) > match_threshold
    ORDER BY da.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- ──────────────────────────────────────────────────────────────────
-- 9.7 generar_otp() - Generar código OTP de 6 dígitos
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.generar_otp()
RETURNS VARCHAR(6)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
END;
$$;

-- ══════════════════════════════════════════════════════════════════
-- 10. TRIGGERS
-- ══════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────
-- 10.1 Trigger para updated_at automático
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Aplicar trigger a todas las tablas con updated_at
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN 
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
          AND tablename IN (
              'copropiedades', 'asambleas', 'unidades', 'participantes_asamblea',
              'preguntas', 'delegaciones', 'user_profiles', 'sesiones_activas'
          )
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS set_updated_at ON public.%I;
            CREATE TRIGGER set_updated_at
                BEFORE UPDATE ON public.%I
                FOR EACH ROW
                EXECUTE FUNCTION public.set_updated_at();
        ', t, t);
    END LOOP;
END $$;

-- ──────────────────────────────────────────────────────────────────
-- 10.2 Trigger de auditoría para cambios de estado de asamblea
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.trigger_audit_asamblea_estado()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO public.audit_logs (
            accion,
            entidad,
            entidad_id,
            asamblea_id,
            copropiedad_id,
            usuario_id,
            datos_json
        ) VALUES (
            'ASAMBLEA_ESTADO',
            'asambleas',
            NEW.id,
            NEW.id,
            NEW.copropiedad_id,
            auth.uid(),
            jsonb_build_object(
                'estado_anterior', OLD.estado,
                'estado_nuevo', NEW.estado
            )
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_asamblea_estado ON public.asambleas;
CREATE TRIGGER audit_asamblea_estado
    AFTER UPDATE ON public.asambleas
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_audit_asamblea_estado();

-- ──────────────────────────────────────────────────────────────────
-- 10.3 Trigger de auditoría para estado de preguntas
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.trigger_audit_pregunta_estado()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF OLD.estado IS DISTINCT FROM NEW.estado THEN
        INSERT INTO public.audit_logs (
            accion,
            entidad,
            entidad_id,
            asamblea_id,
            usuario_id,
            datos_json
        ) VALUES (
            CASE NEW.estado
                WHEN 'Activa' THEN 'PREGUNTA_ABRIR'
                WHEN 'Cerrada' THEN 'PREGUNTA_CERRAR'
                ELSE 'PREGUNTA_ESTADO'
            END,
            'preguntas',
            NEW.id,
            NEW.asamblea_id,
            auth.uid(),
            jsonb_build_object(
                'estado_anterior', OLD.estado,
                'estado_nuevo', NEW.estado,
                'texto', NEW.texto
            )
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_pregunta_estado ON public.preguntas;
CREATE TRIGGER audit_pregunta_estado
    AFTER UPDATE ON public.preguntas
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_audit_pregunta_estado();

-- ──────────────────────────────────────────────────────────────────
-- 10.4 Trigger de auditoría para votos
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.trigger_audit_voto()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_asamblea_id UUID;
BEGIN
    SELECT asamblea_id INTO v_asamblea_id
    FROM public.preguntas
    WHERE id = NEW.pregunta_id;
    
    INSERT INTO public.audit_logs (
        accion,
        entidad,
        entidad_id,
        asamblea_id,
        participante_id,
        datos_json,
        nivel
    ) VALUES (
        'VOTO',
        'registro_votos',
        NEW.id,
        v_asamblea_id,
        NEW.participante_id,
        jsonb_build_object(
            'pregunta_id', NEW.pregunta_id,
            'valor_voto', NEW.valor_voto,
            'peso_aplicado', NEW.peso_aplicado,
            'origen', NEW.origen_voto,
            'voto_uuid', NEW.voto_uuid
        ),
        'INFO'
    );
    
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_voto ON public.registro_votos;
CREATE TRIGGER audit_voto
    AFTER INSERT ON public.registro_votos
    FOR EACH ROW
    EXECUTE FUNCTION public.trigger_audit_voto();

-- ──────────────────────────────────────────────────────────────────
-- 10.5 Trigger para auto-crear perfil al registrar usuario
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_is_super_admin BOOLEAN;
BEGIN
    -- Verificar si es super_admin (@s360.tech)
    v_is_super_admin := (NEW.email LIKE '%@s360.tech');
    
    -- Crear perfil
    INSERT INTO public.user_profiles (
        id,
        email,
        rol,
        onboarding_completado,
        activo
    ) VALUES (
        NEW.id,
        NEW.email,
        CASE WHEN v_is_super_admin THEN 'super_admin' ELSE 'admin' END,
        v_is_super_admin, -- super_admin no necesita onboarding
        true
    );
    
    -- Log
    INSERT INTO public.audit_logs (accion, usuario_id, datos_json)
    VALUES (
        'USER_CREATED',
        NEW.id,
        jsonb_build_object(
            'email', NEW.email,
            'is_super_admin', v_is_super_admin
        )
    );
    
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ══════════════════════════════════════════════════════════════════
-- 11. ROW LEVEL SECURITY (RLS) POLICIES
-- ══════════════════════════════════════════════════════════════════

-- Activar RLS en todas las tablas
ALTER TABLE public.copropiedades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asambleas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participantes_asamblea ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preguntas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registro_votos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delegaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sesiones_activas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dead_letter_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentos_asamblea ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.soporte_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- NOTA: invitations NO tiene RLS (manejado por funciones SECURITY DEFINER)
ALTER TABLE public.invitations DISABLE ROW LEVEL SECURITY;

-- ──────────────────────────────────────────────────────────────────
-- 11.1 POLICIES - COPROPIEDADES
-- ──────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "copropiedades_select_admin" ON public.copropiedades;
CREATE POLICY "copropiedades_select_admin" ON public.copropiedades
    FOR SELECT
    TO authenticated
    USING (
        -- super_admin ve todas
        public.has_role(auth.uid(), 'super_admin')
        OR
        -- admin ve solo su copropiedad
        id IN (
            SELECT copropiedad_id 
            FROM public.user_profiles 
            WHERE user_profiles.id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "copropiedades_update_super_admin" ON public.copropiedades;
CREATE POLICY "copropiedades_update_super_admin" ON public.copropiedades
    FOR UPDATE
    TO authenticated
    USING (public.has_role(auth.uid(), 'super_admin'))
    WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- ──────────────────────────────────────────────────────────────────
-- 11.2 POLICIES - ASAMBLEAS
-- ──────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "asambleas_select_admin" ON public.asambleas;
CREATE POLICY "asambleas_select_admin" ON public.asambleas
    FOR SELECT
    TO authenticated
    USING (
        public.has_role(auth.uid(), 'super_admin')
        OR
        copropiedad_id IN (
            SELECT copropiedad_id 
            FROM public.user_profiles 
            WHERE id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "asambleas_insert_admin" ON public.asambleas;
CREATE POLICY "asambleas_insert_admin" ON public.asambleas
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.has_role(auth.uid(), 'super_admin')
        OR
        public.has_role(auth.uid(), 'admin')
    );

DROP POLICY IF EXISTS "asambleas_update_admin" ON public.asambleas;
CREATE POLICY "asambleas_update_admin" ON public.asambleas
    FOR UPDATE
    TO authenticated
    USING (
        public.has_role(auth.uid(), 'super_admin')
        OR
        (public.has_role(auth.uid(), 'admin') AND copropiedad_id IN (
            SELECT copropiedad_id FROM public.user_profiles WHERE id = auth.uid()
        ))
    );

-- ──────────────────────────────────────────────────────────────────
-- 11.3 POLICIES - PREGUNTAS_CON_RESULTADOS (Vista pública)
-- ──────────────────────────────────────────────────────────────────

-- IMPORTANTE: Esta vista debe ser accesible públicamente para proyección
GRANT SELECT ON public.preguntas_con_resultados TO anon;
GRANT SELECT ON public.preguntas_con_resultados TO authenticated;

-- ──────────────────────────────────────────────────────────────────
-- 11.4 POLICIES - PARTICIPANTES_ASAMBLEA
-- ──────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "participantes_select_admin" ON public.participantes_asamblea;
CREATE POLICY "participantes_select_admin" ON public.participantes_asamblea
    FOR SELECT
    TO authenticated
    USING (
        public.has_role(auth.uid(), 'super_admin')
        OR
        asamblea_id IN (
            SELECT a.id 
            FROM public.asambleas a
            JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id
            WHERE up.id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "participantes_insert_admin" ON public.participantes_asamblea;
CREATE POLICY "participantes_insert_admin" ON public.participantes_asamblea
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.has_role(auth.uid(), 'super_admin')
        OR
        public.has_role(auth.uid(), 'admin')
    );

DROP POLICY IF EXISTS "participantes_update_admin" ON public.participantes_asamblea;
CREATE POLICY "participantes_update_admin" ON public.participantes_asamblea
    FOR UPDATE
    TO authenticated
    USING (
        public.has_role(auth.uid(), 'super_admin')
        OR
        (public.has_role(auth.uid(), 'admin') AND asamblea_id IN (
            SELECT a.id 
            FROM public.asambleas a
            JOIN public.user_profiles up ON up.copropiedad_id = a.copropiedad_id
            WHERE up.id = auth.uid()
        ))
    );

-- ──────────────────────────────────────────────────────────────────
-- 11.5 POLICIES - SERVICE ROLE (Backend WhatsApp/n8n)
-- ──────────────────────────────────────────────────────────────────

-- El service_role tiene acceso completo, se maneja a nivel de Supabase
-- Estas policies permiten a service_role hacer CRUD completo en tablas backend

DROP POLICY IF EXISTS "backend_full_access_sesiones" ON public.sesiones_activas;
CREATE POLICY "backend_full_access_sesiones" ON public.sesiones_activas
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "backend_full_access_queue" ON public.message_queue;
CREATE POLICY "backend_full_access_queue" ON public.message_queue
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "backend_full_access_dlq" ON public.dead_letter_queue;
CREATE POLICY "backend_full_access_dlq" ON public.dead_letter_queue
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "backend_full_access_conversations" ON public.conversations_history;
CREATE POLICY "backend_full_access_conversations" ON public.conversations_history
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "backend_full_access_locks" ON public.user_locks;
CREATE POLICY "backend_full_access_locks" ON public.user_locks
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ──────────────────────────────────────────────────────────────────
-- 11.6 POLICIES - AUDIT_LOGS
-- ──────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "audit_logs_insert_all" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_all" ON public.audit_logs
    FOR INSERT
    TO authenticated, service_role
    WITH CHECK (true);

DROP POLICY IF EXISTS "audit_logs_select_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs
    FOR SELECT
    TO authenticated
    USING (
        public.has_role(auth.uid(), 'super_admin')
        OR
        (copropiedad_id IN (
            SELECT copropiedad_id 
            FROM public.user_profiles 
            WHERE id = auth.uid()
        ))
    );

-- ──────────────────────────────────────────────────────────────────
-- 11.7 POLICIES - USER_PROFILES
-- ──────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "profiles_select_own" ON public.user_profiles;
CREATE POLICY "profiles_select_own" ON public.user_profiles
    FOR SELECT
    TO authenticated
    USING (id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "profiles_update_own" ON public.user_profiles;
CREATE POLICY "profiles_update_own" ON public.user_profiles
    FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- ══════════════════════════════════════════════════════════════════
-- 12. STORAGE BUCKET PARA LOGOS
-- ══════════════════════════════════════════════════════════════════

-- Crear bucket si no existe (requiere service_role, se ejecuta manualmente)
-- insert into storage.buckets (id, name, public)
-- values ('copropiedades', 'copropiedades', true)
-- on conflict (id) do nothing;

-- Policy para uploads
-- create policy "Users can upload logos"
-- on storage.objects for insert
-- to authenticated
-- with check (
--   bucket_id = 'copropiedades' and
--   (storage.foldername(name))[1] in (
--     select copropiedad_id::text from user_profiles where id = auth.uid()
--   )
-- );

-- ══════════════════════════════════════════════════════════════════
-- 13. ÍNDICES DE RENDIMIENTO ADICIONALES
-- ══════════════════════════════════════════════════════════════════

-- Ya creados arriba, pero listados aquí como referencia:
-- - idx_participantes_asamblea_id
-- - idx_participantes_unidad_id  
-- - idx_participantes_telefono
-- - idx_participantes_codigo
-- - idx_preguntas_asamblea
-- - idx_preguntas_orden
-- - idx_votos_pregunta
-- - idx_votos_participante
-- - idx_conversations_embedding (HNSW)
-- - idx_docs_embedding (HNSW)
-- - idx_audit_accion, idx_audit_asamblea, idx_audit_created

CREATE INDEX IF NOT EXISTS idx_asambleas_fecha ON public.asambleas(fecha_hora_inicio DESC);
CREATE INDEX IF NOT EXISTS idx_asambleas_estado ON public.asambleas(estado);
CREATE INDEX IF NOT EXISTS idx_unidades_copropiedad ON public.unidades(copropiedad_id);

-- ══════════════════════════════════════════════════════════════════
-- 14. GRANTS NECESARIOS
-- ══════════════════════════════════════════════════════════════════

-- Dar permisos a roles de Supabase
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Tablas
GRANT SELECT ON public.copropiedades TO authenticated;
GRANT SELECT ON public.asambleas TO authenticated;
GRANT SELECT ON public.unidades TO authenticated;
GRANT SELECT ON public.participantes_asamblea TO authenticated;
GRANT SELECT ON public.preguntas TO authenticated;
GRANT SELECT ON public.registro_votos TO authenticated;
GRANT SELECT ON public.delegaciones TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT ON public.user_profiles TO authenticated;

-- Vistas públicas
GRANT SELECT ON public.preguntas_con_resultados TO anon, authenticated;

-- Funciones
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invitation(TEXT, app_role, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_invitation_token(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_invitation(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_admins() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cerrar_ronda_con_abstenciones(UUID) TO authenticated;

-- Backend functions (service_role)
GRANT EXECUTE ON FUNCTION public.adquirir_lock(TEXT, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.liberar_lock(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.siguiente_mensaje_pendiente(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_participante_por_telefono(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_conversaciones_similares(vector, TEXT, FLOAT, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_documentos(vector, UUID, FLOAT, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.generar_otp() TO service_role;

-- ══════════════════════════════════════════════════════════════════
-- 15. COMENTARIOS FINALES Y VALIDACIÓN
-- ══════════════════════════════════════════════════════════════════

DO $$
BEGIN
    RAISE NOTICE '✅ Migración consolidada completada exitosamente';
    RAISE NOTICE '📊 Tablas creadas/actualizadas: %', (
        SELECT count(*) 
        FROM pg_tables 
        WHERE schemaname = 'public'
    );
    RAISE NOTICE '🔧 Funciones creadas: %', (
        SELECT count(*) 
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public' 
          AND p.prokind = 'f'
          AND NOT p.proname LIKE 'halfvec%'
          AND NOT p.proname LIKE 'sparsevec%'
          AND NOT p.proname LIKE 'vector%'
    );
    RAISE NOTICE '👁️ Vistas creadas: %', (
        SELECT count(*) 
        FROM pg_views 
        WHERE schemaname = 'public'
    );
END $$;
