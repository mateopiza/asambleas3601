export type EstadoAsamblea = 'Registro' | 'En Sesion' | 'Votacion Abierta' | 'Finalizada';
export type TipoUsuario = 'PROPIETARIO' | 'DELEGADO';
export type EstadoAcreditacion = 'sin_acreditar' | 'acreditado';
export type EstadoPregunta = 'Borrador' | 'Activa' | 'Cerrada';
export type TipoCalculo = 'COEFICIENTE' | 'NOMINAL';
export type OrigenVoto = 'CONFIRMADO' | 'ABSTENCION_AUTO';
export type TipoUnidad = 'apartamento' | 'penthouse' | 'local_comercial' | 'parqueadero' | 'deposito' | 'oficina';
export type AppRole = 'superadmin' | 'admin_copropiedad' | 'auditor';

export interface ConfigAsamblea {
  id: number;
  asamblea_uuid: string | null;
  nombre_edificio: string;
  fecha_asamblea: string;
  estado_asamblea: EstadoAsamblea;
  nit_copropiedad: string | null;
  admin_nombre: string;
  admin_email: string;
  admin_telefono: string | null;
  url_documentacion: string | null;
  template_hsm_id: string | null;
  copropiedad_id: string | null;
  salt_hash: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CensoMaestro {
  id: number;
  telefono_id: string;
  codigo_acceso: string;
  nombre_completo: string;
  nombre_unidad: string;
  coeficiente: number;
  tipo_usuario: TipoUsuario;
  asamblea_id: number;
  estado_acreditacion: EstadoAcreditacion;
  fecha_acreditacion: string | null;
  qr_token: string | null;
  delegado_nombre: string | null;
  delegado_telefono: string | null;
  unidad_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface GestionPregunta {
  id: number;
  texto_pregunta: string;
  opciones_json: string[];
  orden_presentacion: number;
  ronda_numero: number;
  tipo_calculo: TipoCalculo;
  estado: EstadoPregunta;
  asamblea_id: number;
  visible_en_proyeccion: boolean;
  creado_por: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface RegistroVoto {
  id: number;
  voto_uuid: string | null;
  pregunta_ref: number;
  usuario_ref: number;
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
  participante_id: number | null;
  asamblea_id: number | null;
  copropiedad_id: string | null;
  detalle_json: Record<string, unknown> | null;
  ip_origen: string | null;
  created_at: string | null;
}

export interface VistaDashboardAsamblea {
  asamblea_id: number;
  nombre_edificio: string;
  estado_asamblea: EstadoAsamblea;
  total_participantes: number;
  acreditados: number;
  porcentaje_quorum: number;
}

export interface VistaResultadoVotacion {
  pregunta_id: number;
  texto_pregunta: string;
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
  participante_id?: number;
  nombre?: string;
  unidad?: string;
  quorum?: QuorumResult;
  error?: 'QR_INVALIDO' | 'YA_ACREDITADO';
}
