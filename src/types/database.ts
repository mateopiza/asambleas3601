export type EstadoAsamblea = 'CONVOCADA' | 'EN_SESION' | 'CERRADA' | 'CANCELADA';
export type TipoUsuario = 'PROPIETARIO' | 'DELEGADO';
export type EstadoAcreditacion = 'sin_acreditar' | 'acreditado';
export type EstadoPregunta = 'Borrador' | 'Activa' | 'Cerrada';
export type TipoCalculo = 'COEFICIENTE' | 'NOMINAL';
export type OrigenVoto = 'CONFIRMADO' | 'ABSTENCION_AUTO';
export type TipoUnidad = 'apartamento' | 'penthouse' | 'local_comercial' | 'parqueadero' | 'deposito' | 'oficina';
export type AppRole = 'super_admin' | 'admin' | 'viewer';
export type TipoPersona = 'propietario' | 'delegado';

export interface ConfigAsamblea {
  id: string;
  asamblea_uuid: string | null;
  nombre_evento: string;
  fecha_hora_inicio: string;
  fecha_hora_fin: string | null;
  estado: EstadoAsamblea;
  nit_copropiedad: string | null;
  admin_nombre: string;
  admin_email: string;
  admin_telefono: string | null;
  url_documentacion: string | null;
  template_hsm_id: string | null;
  copropiedad_id: string | null;
  salt_hash: string | null;
  total_unidades: number | null;
  quorum_minimo_pct: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CensoMaestro {
  id: string;
  telefono_id: string;
  codigo_acceso: string;
  nombre_completo: string;
  nombre_unidad: string;
  coeficiente: number;
  tipo_usuario: TipoUsuario;
  tipo_persona: TipoPersona;
  asamblea_id: string;
  estado_acreditacion: EstadoAcreditacion;
  fecha_acreditacion: string | null;
  qr_token: string | null;
  qr_generado: boolean | null;
  qr_generado_at: string | null;
  qr_invalidado: boolean | null;
  qr_escaneado_presencial: boolean | null;
  bloqueado_por_delegacion: boolean | null;
  delegado_nombre: string | null;
  delegado_telefono: string | null;
  unidad_id: string | null;
  email_acreditacion: string | null;
  email_confirmado: boolean | null;
  celular_otp: string | null;
  celular_otp_expires_at: string | null;
  celular_intentos_otp: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface GestionPregunta {
  id: string;
  texto: string;
  opciones_json: string[];
  orden: number;
  ronda_numero: number;
  tipo_calculo: TipoCalculo;
  estado: EstadoPregunta;
  asamblea_id: string;
  visible_en_proyeccion: boolean;
  fecha_apertura: string | null;
  fecha_cierre_ronda: string | null;
  creado_por: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface RegistroVoto {
  id: string;
  voto_uuid: string | null;
  pregunta_ref: string;
  usuario_ref: string;
  valor_voto: string;
  peso_aplicado: number;
  origen_voto: OrigenVoto;
  hash_seguridad: string;
  coeficiente_momento: number | null;
  created_at: string | null;
}

export interface Copropiedad {
  id: string;
  nombre: string;
  nit: string | null;
  direccion: string | null;
  ciudad: string | null;
  telefono_admin: string | null;
  email_admin: string | null;
  logo_url: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface Unidad {
  id: string;
  copropiedad_id: string;
  codigo: string;
  tipo: TipoUnidad;
  propietario_nombre: string | null;
  propietario_telefono: string | null;
  propietario_email: string | null;
  coeficiente: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  copropiedad_id: string | null;
  created_at: string | null;
}

export interface AuditLog {
  id: string;
  accion: string;
  usuario_id: string | null;
  entidad: string | null;
  entidad_id: string | null;
  asamblea_id: string | null;
  copropiedad_id: string | null;
  datos_json: Record<string, unknown> | null;
  ip_origen: string | null;
  created_at: string | null;
}

export interface VistaDashboardAsamblea {
  asamblea_id: string;
  nombre_evento: string;
  estado: EstadoAsamblea;
  total_participantes: number;
  acreditados: number;
  porcentaje_quorum: number;
}

export interface VistaResultadoVotacion {
  pregunta_id: string;
  texto: string;
  estado_pregunta: EstadoPregunta;
  visible_en_proyeccion: boolean;
  valor_voto: string;
  total_votos: number;
  total_peso: number;
}

export interface QuorumResult {
  total_participantes: number;
  acreditados: number;
  total_coeficiente: number;
  coeficiente_acreditado: number;
  porcentaje_quorum: number;
}

export interface AcreditarResult {
  ok: boolean;
  participante_id?: string;
  nombre?: string;
  unidad?: string;
  quorum?: QuorumResult;
  error?: 'QR_INVALIDO' | 'YA_ACREDITADO';
}

export interface Invitation {
  id: string;
  token: string;
  email: string;
  rol: 'admin' | 'viewer';
  copropiedad_id: string;
  copropiedad_nombre?: string;
  created_by: string | null;
  used: boolean;
  used_at: string | null;
  used_by: string | null;
  expires_at: string;
  created_at: string;
}

export interface Delegacion {
  id: string;
  estado: 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO';
  asamblea_id: string | null;
  propietario_participante_id: string | null;
  delegado_participante_id: string | null;
  notas_admin: string | null;
  cupo: number | null;
  coeficiente: number | null;
  copropiedad_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}
