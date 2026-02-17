export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      asambleas: {
        Row: {
          admin_email: string
          admin_nombre: string
          admin_telefono: string | null
          asamblea_uuid: string | null
          copropiedad_id: string
          created_at: string | null
          estado: Database["public"]["Enums"]["estado_asamblea"] | null
          fecha_hora_fin: string | null
          fecha_hora_inicio: string
          id: string
          nit_copropiedad: string | null
          nombre_evento: string
          quorum_minimo_pct: number | null
          salt_hash: string | null
          template_hsm_id: string | null
          total_unidades: number | null
          updated_at: string | null
          url_documentacion: string | null
        }
        Insert: {
          admin_email: string
          admin_nombre: string
          admin_telefono?: string | null
          asamblea_uuid?: string | null
          copropiedad_id: string
          created_at?: string | null
          estado?: Database["public"]["Enums"]["estado_asamblea"] | null
          fecha_hora_fin?: string | null
          fecha_hora_inicio: string
          id?: string
          nit_copropiedad?: string | null
          nombre_evento: string
          quorum_minimo_pct?: number | null
          salt_hash?: string | null
          template_hsm_id?: string | null
          total_unidades?: number | null
          updated_at?: string | null
          url_documentacion?: string | null
        }
        Update: {
          admin_email?: string
          admin_nombre?: string
          admin_telefono?: string | null
          asamblea_uuid?: string | null
          copropiedad_id?: string
          created_at?: string | null
          estado?: Database["public"]["Enums"]["estado_asamblea"] | null
          fecha_hora_fin?: string | null
          fecha_hora_inicio?: string
          id?: string
          nit_copropiedad?: string | null
          nombre_evento?: string
          quorum_minimo_pct?: number | null
          salt_hash?: string | null
          template_hsm_id?: string | null
          total_unidades?: number | null
          updated_at?: string | null
          url_documentacion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asambleas_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asambleas_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          accion: string
          asamblea_id: string | null
          copropiedad_id: string | null
          created_at: string | null
          datos_json: Json | null
          entidad: string | null
          entidad_id: string | null
          id: string
          ip_origen: string | null
          nivel: string | null
          participante_id: string | null
          telefono: string | null
          user_agent: string | null
          usuario_id: string | null
        }
        Insert: {
          accion: string
          asamblea_id?: string | null
          copropiedad_id?: string | null
          created_at?: string | null
          datos_json?: Json | null
          entidad?: string | null
          entidad_id?: string | null
          id?: string
          ip_origen?: string | null
          nivel?: string | null
          participante_id?: string | null
          telefono?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Update: {
          accion?: string
          asamblea_id?: string | null
          copropiedad_id?: string | null
          created_at?: string | null
          datos_json?: Json | null
          entidad?: string | null
          entidad_id?: string | null
          id?: string
          ip_origen?: string | null
          nivel?: string | null
          participante_id?: string | null
          telefono?: string | null
          user_agent?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
        ]
      }
      conversations_history: {
        Row: {
          created_at: string | null
          id: string
          intencion: string | null
          mensaje_usuario: string
          modelo_llm: string | null
          participante_id: string | null
          respuesta_vera: string
          telefono: string
          tokens_usados: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          intencion?: string | null
          mensaje_usuario: string
          modelo_llm?: string | null
          participante_id?: string | null
          respuesta_vera: string
          telefono: string
          tokens_usados?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          intencion?: string | null
          mensaje_usuario?: string
          modelo_llm?: string | null
          participante_id?: string | null
          respuesta_vera?: string
          telefono?: string
          tokens_usados?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_history_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "participantes_asamblea"
            referencedColumns: ["id"]
          },
        ]
      }
      copropiedades: {
        Row: {
          activo: boolean | null
          ciudad: string | null
          created_at: string | null
          direccion: string | null
          email_admin: string | null
          id: string
          logo_url: string | null
          nit: string | null
          nombre: string
          telefono_admin: string | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          ciudad?: string | null
          created_at?: string | null
          direccion?: string | null
          email_admin?: string | null
          id?: string
          logo_url?: string | null
          nit?: string | null
          nombre: string
          telefono_admin?: string | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          ciudad?: string | null
          created_at?: string | null
          direccion?: string | null
          email_admin?: string | null
          id?: string
          logo_url?: string | null
          nit?: string | null
          nombre?: string
          telefono_admin?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      dead_letter_queue: {
        Row: {
          context_json: Json | null
          created_at: string | null
          error_message: string | null
          error_stack: string | null
          error_type: string | null
          id: string
          max_retries: number | null
          message_id: string | null
          payload_json: Json
          resolved_at: string | null
          retry_count: number | null
          scheduled_retry_at: string | null
          status: Database["public"]["Enums"]["estado_dlq"] | null
          telefono: string | null
        }
        Insert: {
          context_json?: Json | null
          created_at?: string | null
          error_message?: string | null
          error_stack?: string | null
          error_type?: string | null
          id?: string
          max_retries?: number | null
          message_id?: string | null
          payload_json: Json
          resolved_at?: string | null
          retry_count?: number | null
          scheduled_retry_at?: string | null
          status?: Database["public"]["Enums"]["estado_dlq"] | null
          telefono?: string | null
        }
        Update: {
          context_json?: Json | null
          created_at?: string | null
          error_message?: string | null
          error_stack?: string | null
          error_type?: string | null
          id?: string
          max_retries?: number | null
          message_id?: string | null
          payload_json?: Json
          resolved_at?: string | null
          retry_count?: number | null
          scheduled_retry_at?: string | null
          status?: Database["public"]["Enums"]["estado_dlq"] | null
          telefono?: string | null
        }
        Relationships: []
      }
      delegaciones: {
        Row: {
          asamblea_id: string
          cedula_delegado: string | null
          celular_delegado: string | null
          coeficiente: number | null
          copropiedad_id: string | null
          correo_delegado: string | null
          created_at: string | null
          cupo: number | null
          delegado_participante_id: string | null
          documento_confirmado_at: string | null
          documento_enviado_at: string | null
          estado: string | null
          id: string
          nombre_delegado: string | null
          notas_admin: string | null
          propietario_participante_id: string
          tipo: string | null
          updated_at: string | null
        }
        Insert: {
          asamblea_id: string
          cedula_delegado?: string | null
          celular_delegado?: string | null
          coeficiente?: number | null
          copropiedad_id?: string | null
          correo_delegado?: string | null
          created_at?: string | null
          cupo?: number | null
          delegado_participante_id?: string | null
          documento_confirmado_at?: string | null
          documento_enviado_at?: string | null
          estado?: string | null
          id?: string
          nombre_delegado?: string | null
          notas_admin?: string | null
          propietario_participante_id: string
          tipo?: string | null
          updated_at?: string | null
        }
        Update: {
          asamblea_id?: string
          cedula_delegado?: string | null
          celular_delegado?: string | null
          coeficiente?: number | null
          copropiedad_id?: string | null
          correo_delegado?: string | null
          created_at?: string | null
          cupo?: number | null
          delegado_participante_id?: string | null
          documento_confirmado_at?: string | null
          documento_enviado_at?: string | null
          estado?: string | null
          id?: string
          nombre_delegado?: string | null
          notas_admin?: string | null
          propietario_participante_id?: string
          tipo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delegaciones_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delegaciones_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delegaciones_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
          {
            foreignKeyName: "delegaciones_delegado_participante_id_fkey"
            columns: ["delegado_participante_id"]
            isOneToOne: false
            referencedRelation: "participantes_asamblea"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delegaciones_propietario_participante_id_fkey"
            columns: ["propietario_participante_id"]
            isOneToOne: false
            referencedRelation: "participantes_asamblea"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_asamblea: {
        Row: {
          asamblea_id: string
          contenido: string
          contenido_texto: string | null
          created_at: string | null
          id: string
          metadata_json: Json | null
          tipo_documento: string | null
          titulo: string
          url_publica: string | null
        }
        Insert: {
          asamblea_id: string
          contenido: string
          contenido_texto?: string | null
          created_at?: string | null
          id?: string
          metadata_json?: Json | null
          tipo_documento?: string | null
          titulo: string
          url_publica?: string | null
        }
        Update: {
          asamblea_id?: string
          contenido?: string
          contenido_texto?: string | null
          created_at?: string | null
          id?: string
          metadata_json?: Json | null
          tipo_documento?: string | null
          titulo?: string
          url_publica?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentos_asamblea_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          copropiedad_id: string
          created_at: string | null
          created_by: string | null
          email: string
          expires_at: string | null
          id: string
          rol: Database["public"]["Enums"]["app_role"] | null
          token: string | null
          used: boolean | null
          used_at: string | null
        }
        Insert: {
          copropiedad_id: string
          created_at?: string | null
          created_by?: string | null
          email: string
          expires_at?: string | null
          id?: string
          rol?: Database["public"]["Enums"]["app_role"] | null
          token?: string | null
          used?: boolean | null
          used_at?: string | null
        }
        Update: {
          copropiedad_id?: string
          created_at?: string | null
          created_by?: string | null
          email?: string
          expires_at?: string | null
          id?: string
          rol?: Database["public"]["Enums"]["app_role"] | null
          token?: string | null
          used?: boolean | null
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
        ]
      }
      message_queue: {
        Row: {
          audio_id: string | null
          audio_transcrito: string | null
          created_at: string | null
          error_msg: string | null
          estado: string | null
          id: string
          intento: number | null
          mensaje: string | null
          message_id: string | null
          nombre_contacto: string | null
          procesado_at: string | null
          telefono: string
          timestamp_origen: number | null
          tipo_mensaje: string | null
        }
        Insert: {
          audio_id?: string | null
          audio_transcrito?: string | null
          created_at?: string | null
          error_msg?: string | null
          estado?: string | null
          id?: string
          intento?: number | null
          mensaje?: string | null
          message_id?: string | null
          nombre_contacto?: string | null
          procesado_at?: string | null
          telefono: string
          timestamp_origen?: number | null
          tipo_mensaje?: string | null
        }
        Update: {
          audio_id?: string | null
          audio_transcrito?: string | null
          created_at?: string | null
          error_msg?: string | null
          estado?: string | null
          id?: string
          intento?: number | null
          mensaje?: string | null
          message_id?: string | null
          nombre_contacto?: string | null
          procesado_at?: string | null
          telefono?: string
          timestamp_origen?: number | null
          tipo_mensaje?: string | null
        }
        Relationships: []
      }
      participantes_asamblea: {
        Row: {
          asamblea_id: string
          bloqueado_por_delegacion: boolean | null
          cedula_propietario: string | null
          celular_confirmado: boolean | null
          celular_intentos_otp: number | null
          celular_otp: string | null
          celular_otp_expires_at: string | null
          codigo_acceso: string | null
          coeficiente: number | null
          created_at: string | null
          delegacion_pendiente: boolean | null
          delegacion_tipo: string | null
          delegado_nombre: string | null
          delegado_telefono: string | null
          email_acreditacion: string | null
          email_confirmado: boolean | null
          email_token: string | null
          email_token_expires_at: string | null
          es_delegado: boolean | null
          estado_acreditacion:
            | Database["public"]["Enums"]["estado_acreditacion"]
            | null
          fecha_acreditacion: string | null
          id: string
          nombre_completo: string | null
          nombre_unidad: string | null
          qr_escaneado_presencial: boolean | null
          qr_generado: boolean | null
          qr_generado_at: string | null
          qr_invalidado: boolean | null
          qr_token: string | null
          telefono_id: string | null
          telefono_vinculado: string | null
          tipo_persona: Database["public"]["Enums"]["tipo_usuario_censo"] | null
          tipo_usuario: string | null
          unidad_id: string | null
          updated_at: string | null
        }
        Insert: {
          asamblea_id: string
          bloqueado_por_delegacion?: boolean | null
          cedula_propietario?: string | null
          celular_confirmado?: boolean | null
          celular_intentos_otp?: number | null
          celular_otp?: string | null
          celular_otp_expires_at?: string | null
          codigo_acceso?: string | null
          coeficiente?: number | null
          created_at?: string | null
          delegacion_pendiente?: boolean | null
          delegacion_tipo?: string | null
          delegado_nombre?: string | null
          delegado_telefono?: string | null
          email_acreditacion?: string | null
          email_confirmado?: boolean | null
          email_token?: string | null
          email_token_expires_at?: string | null
          es_delegado?: boolean | null
          estado_acreditacion?:
            | Database["public"]["Enums"]["estado_acreditacion"]
            | null
          fecha_acreditacion?: string | null
          id?: string
          nombre_completo?: string | null
          nombre_unidad?: string | null
          qr_escaneado_presencial?: boolean | null
          qr_generado?: boolean | null
          qr_generado_at?: string | null
          qr_invalidado?: boolean | null
          qr_token?: string | null
          telefono_id?: string | null
          telefono_vinculado?: string | null
          tipo_persona?:
            | Database["public"]["Enums"]["tipo_usuario_censo"]
            | null
          tipo_usuario?: string | null
          unidad_id?: string | null
          updated_at?: string | null
        }
        Update: {
          asamblea_id?: string
          bloqueado_por_delegacion?: boolean | null
          cedula_propietario?: string | null
          celular_confirmado?: boolean | null
          celular_intentos_otp?: number | null
          celular_otp?: string | null
          celular_otp_expires_at?: string | null
          codigo_acceso?: string | null
          coeficiente?: number | null
          created_at?: string | null
          delegacion_pendiente?: boolean | null
          delegacion_tipo?: string | null
          delegado_nombre?: string | null
          delegado_telefono?: string | null
          email_acreditacion?: string | null
          email_confirmado?: boolean | null
          email_token?: string | null
          email_token_expires_at?: string | null
          es_delegado?: boolean | null
          estado_acreditacion?:
            | Database["public"]["Enums"]["estado_acreditacion"]
            | null
          fecha_acreditacion?: string | null
          id?: string
          nombre_completo?: string | null
          nombre_unidad?: string | null
          qr_escaneado_presencial?: boolean | null
          qr_generado?: boolean | null
          qr_generado_at?: string | null
          qr_invalidado?: boolean | null
          qr_token?: string | null
          telefono_id?: string | null
          telefono_vinculado?: string | null
          tipo_persona?:
            | Database["public"]["Enums"]["tipo_usuario_censo"]
            | null
          tipo_usuario?: string | null
          unidad_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participantes_asamblea_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participantes_asamblea_unidad_id_fkey"
            columns: ["unidad_id"]
            isOneToOne: false
            referencedRelation: "unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      preguntas: {
        Row: {
          asamblea_id: string
          creado_por: string | null
          created_at: string | null
          descripcion: string | null
          duracion_minutos: number | null
          estado: Database["public"]["Enums"]["estado_pregunta"] | null
          fecha_apertura: string | null
          fecha_cierre_ronda: string | null
          id: string
          opciones_json: Json | null
          orden: number | null
          ronda_numero: number | null
          texto: string
          tipo_calculo: Database["public"]["Enums"]["tipo_calculo_voto"] | null
          updated_at: string | null
          visible_en_proyeccion: boolean | null
        }
        Insert: {
          asamblea_id: string
          creado_por?: string | null
          created_at?: string | null
          descripcion?: string | null
          duracion_minutos?: number | null
          estado?: Database["public"]["Enums"]["estado_pregunta"] | null
          fecha_apertura?: string | null
          fecha_cierre_ronda?: string | null
          id?: string
          opciones_json?: Json | null
          orden?: number | null
          ronda_numero?: number | null
          texto: string
          tipo_calculo?: Database["public"]["Enums"]["tipo_calculo_voto"] | null
          updated_at?: string | null
          visible_en_proyeccion?: boolean | null
        }
        Update: {
          asamblea_id?: string
          creado_por?: string | null
          created_at?: string | null
          descripcion?: string | null
          duracion_minutos?: number | null
          estado?: Database["public"]["Enums"]["estado_pregunta"] | null
          fecha_apertura?: string | null
          fecha_cierre_ronda?: string | null
          id?: string
          opciones_json?: Json | null
          orden?: number | null
          ronda_numero?: number | null
          texto?: string
          tipo_calculo?: Database["public"]["Enums"]["tipo_calculo_voto"] | null
          updated_at?: string | null
          visible_en_proyeccion?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "preguntas_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
        ]
      }
      registro_votos: {
        Row: {
          coeficiente_momento: number | null
          created_at: string | null
          es_abstencion_automatica: boolean | null
          hash_seguridad: string | null
          id: string
          origen_voto: Database["public"]["Enums"]["origen_voto"] | null
          participante_id: string
          peso_aplicado: number | null
          pregunta_id: string
          tipo_calculo: string | null
          valor_voto: string
          voto_uuid: string | null
        }
        Insert: {
          coeficiente_momento?: number | null
          created_at?: string | null
          es_abstencion_automatica?: boolean | null
          hash_seguridad?: string | null
          id?: string
          origen_voto?: Database["public"]["Enums"]["origen_voto"] | null
          participante_id: string
          peso_aplicado?: number | null
          pregunta_id: string
          tipo_calculo?: string | null
          valor_voto: string
          voto_uuid?: string | null
        }
        Update: {
          coeficiente_momento?: number | null
          created_at?: string | null
          es_abstencion_automatica?: boolean | null
          hash_seguridad?: string | null
          id?: string
          origen_voto?: Database["public"]["Enums"]["origen_voto"] | null
          participante_id?: string
          peso_aplicado?: number | null
          pregunta_id?: string
          tipo_calculo?: string | null
          valor_voto?: string
          voto_uuid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registro_votos_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "participantes_asamblea"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_votos_pregunta_id_fkey"
            columns: ["pregunta_id"]
            isOneToOne: false
            referencedRelation: "preguntas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registro_votos_pregunta_id_fkey"
            columns: ["pregunta_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["pregunta_id"]
          },
        ]
      }
      sesiones_activas: {
        Row: {
          created_at: string | null
          fecha_ultimo_acceso: string | null
          habeas_data_aceptado: boolean | null
          habeas_data_timestamp: string | null
          id: string
          participante_id: string
          primera_vez: boolean | null
          telefono: string
          updated_at: string | null
          var_acceso_valido: boolean | null
        }
        Insert: {
          created_at?: string | null
          fecha_ultimo_acceso?: string | null
          habeas_data_aceptado?: boolean | null
          habeas_data_timestamp?: string | null
          id?: string
          participante_id: string
          primera_vez?: boolean | null
          telefono: string
          updated_at?: string | null
          var_acceso_valido?: boolean | null
        }
        Update: {
          created_at?: string | null
          fecha_ultimo_acceso?: string | null
          habeas_data_aceptado?: boolean | null
          habeas_data_timestamp?: string | null
          id?: string
          participante_id?: string
          primera_vez?: boolean | null
          telefono?: string
          updated_at?: string | null
          var_acceso_valido?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "sesiones_activas_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: true
            referencedRelation: "participantes_asamblea"
            referencedColumns: ["id"]
          },
        ]
      }
      soporte_tickets: {
        Row: {
          asamblea_id: string | null
          asignado_a: string | null
          asunto: string
          cerrado_at: string | null
          copropiedad_id: string | null
          created_at: string | null
          descripcion: string | null
          estado: string | null
          id: string
          notas_internas: string | null
          participante_id: string | null
          prioridad: string | null
          resuelto_por: string | null
          telefono: string | null
          updated_at: string | null
        }
        Insert: {
          asamblea_id?: string | null
          asignado_a?: string | null
          asunto: string
          cerrado_at?: string | null
          copropiedad_id?: string | null
          created_at?: string | null
          descripcion?: string | null
          estado?: string | null
          id?: string
          notas_internas?: string | null
          participante_id?: string | null
          prioridad?: string | null
          resuelto_por?: string | null
          telefono?: string | null
          updated_at?: string | null
        }
        Update: {
          asamblea_id?: string | null
          asignado_a?: string | null
          asunto?: string
          cerrado_at?: string | null
          copropiedad_id?: string | null
          created_at?: string | null
          descripcion?: string | null
          estado?: string | null
          id?: string
          notas_internas?: string | null
          participante_id?: string | null
          prioridad?: string | null
          resuelto_por?: string | null
          telefono?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "soporte_tickets_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soporte_tickets_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "soporte_tickets_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
          {
            foreignKeyName: "soporte_tickets_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "participantes_asamblea"
            referencedColumns: ["id"]
          },
        ]
      }
      unidades: {
        Row: {
          activo: boolean | null
          celular_propietario: string | null
          codigo: string
          coeficiente: number
          copropiedad_id: string
          created_at: string | null
          email_propietario: string | null
          id: string
          nombre_unidad: string | null
          propietario_email: string | null
          propietario_nombre: string
          propietario_telefono: string | null
          tipo: string | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          celular_propietario?: string | null
          codigo: string
          coeficiente?: number
          copropiedad_id: string
          created_at?: string | null
          email_propietario?: string | null
          id?: string
          nombre_unidad?: string | null
          propietario_email?: string | null
          propietario_nombre: string
          propietario_telefono?: string | null
          tipo?: string | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          celular_propietario?: string | null
          codigo?: string
          coeficiente?: number
          copropiedad_id?: string
          created_at?: string | null
          email_propietario?: string | null
          id?: string
          nombre_unidad?: string | null
          propietario_email?: string | null
          propietario_nombre?: string
          propietario_telefono?: string | null
          tipo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unidades_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidades_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
        ]
      }
      user_locks: {
        Row: {
          expires_at: string | null
          locked: boolean | null
          locked_at: string | null
          queue_item_id: string | null
          telefono: string
        }
        Insert: {
          expires_at?: string | null
          locked?: boolean | null
          locked_at?: string | null
          queue_item_id?: string | null
          telefono: string
        }
        Update: {
          expires_at?: string | null
          locked?: boolean | null
          locked_at?: string | null
          queue_item_id?: string | null
          telefono?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          activo: boolean | null
          avatar_url: string | null
          cargo: string | null
          copropiedad_id: string | null
          created_at: string | null
          email: string
          id: string
          invitado_por: string | null
          nombre_completo: string | null
          onboarding_completado: boolean | null
          rol: string | null
          telefono: string | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          avatar_url?: string | null
          cargo?: string | null
          copropiedad_id?: string | null
          created_at?: string | null
          email: string
          id: string
          invitado_por?: string | null
          nombre_completo?: string | null
          onboarding_completado?: boolean | null
          rol?: string | null
          telefono?: string | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          avatar_url?: string | null
          cargo?: string | null
          copropiedad_id?: string | null
          created_at?: string | null
          email?: string
          id?: string
          invitado_por?: string | null
          nombre_completo?: string | null
          onboarding_completado?: boolean | null
          rol?: string | null
          telefono?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_profiles_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          copropiedad_id: string | null
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          copropiedad_id?: string | null
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          copropiedad_id?: string | null
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "copropiedades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_copropiedad_id_fkey"
            columns: ["copropiedad_id"]
            isOneToOne: false
            referencedRelation: "preguntas_con_resultados"
            referencedColumns: ["copropiedad_id"]
          },
        ]
      }
    }
    Views: {
      preguntas_con_resultados: {
        Row: {
          asamblea_id: string | null
          copropiedad_id: string | null
          estado: Database["public"]["Enums"]["estado_pregunta"] | null
          fecha_apertura: string | null
          fecha_cierre_ronda: string | null
          nombre_asamblea: string | null
          nombre_edificio: string | null
          opciones_json: Json | null
          orden: number | null
          peso_abstencion: number | null
          peso_no: number | null
          peso_si: number | null
          peso_total: number | null
          pregunta_id: string | null
          segundos_restantes: number | null
          texto: string | null
          tipo_calculo: Database["public"]["Enums"]["tipo_calculo_voto"] | null
          total_votos: number | null
          visible_en_proyeccion: boolean | null
          votos_abstencion: number | null
          votos_no: number | null
          votos_si: number | null
        }
        Relationships: [
          {
            foreignKeyName: "preguntas_asamblea_id_fkey"
            columns: ["asamblea_id"]
            isOneToOne: false
            referencedRelation: "asambleas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_invitation: {
        Args: {
          p_cargo?: string
          p_nombre_completo: string
          p_telefono?: string
          p_token: string
        }
        Returns: Json
      }
      cerrar_ronda_con_abstenciones: {
        Args: { p_pregunta_id: string }
        Returns: Json
      }
      complete_onboarding: {
        Args: {
          p_cargo?: string
          p_copropiedad_direccion?: string
          p_copropiedad_email_contacto?: string
          p_copropiedad_nit?: string
          p_nombre_completo: string
          p_telefono?: string
        }
        Returns: Json
      }
      create_invitation: {
        Args: {
          p_copropiedad_id: string
          p_email: string
          p_rol: Database["public"]["Enums"]["app_role"]
        }
        Returns: Json
      }
      get_my_profile: { Args: never; Returns: Json }
      has_role: {
        Args: {
          required_role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Returns: boolean
      }
      list_admins: {
        Args: never
        Returns: {
          activo: boolean
          copropiedad_id: string
          copropiedad_nombre: string
          created_at: string
          email: string
          nombre_completo: string
          onboarding_completado: boolean
          rol: string
          user_id: string
        }[]
      }
      validate_invitation_token: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "viewer"
      estado_acreditacion:
        | "sin_acreditar"
        | "acreditado"
        | "pendiente_otp"
        | "datos_incorrectos"
      estado_asamblea: "CONVOCADA" | "EN_SESION" | "CERRADA" | "CANCELADA"
      estado_dlq:
        | "pending"
        | "retrying"
        | "scheduled_retry"
        | "resolved"
        | "discarded"
        | "manual_review_required"
      estado_pregunta: "Borrador" | "Activa" | "Cerrada"
      estado_ticket: "ABIERTO" | "EN_PROCESO" | "CERRADO"
      nivel_soporte: "NORMAL" | "URGENTE"
      origen_voto: "CONFIRMADO" | "ABSTENCION_AUTO"
      tipo_calculo_voto: "NOMINAL" | "COEFICIENTE"
      tipo_usuario_censo: "propietario" | "delegado"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "admin", "viewer"],
      estado_acreditacion: [
        "sin_acreditar",
        "acreditado",
        "pendiente_otp",
        "datos_incorrectos",
      ],
      estado_asamblea: ["CONVOCADA", "EN_SESION", "CERRADA", "CANCELADA"],
      estado_dlq: [
        "pending",
        "retrying",
        "scheduled_retry",
        "resolved",
        "discarded",
        "manual_review_required",
      ],
      estado_pregunta: ["Borrador", "Activa", "Cerrada"],
      estado_ticket: ["ABIERTO", "EN_PROCESO", "CERRADO"],
      nivel_soporte: ["NORMAL", "URGENTE"],
      origen_voto: ["CONFIRMADO", "ABSTENCION_AUTO"],
      tipo_calculo_voto: ["NOMINAL", "COEFICIENTE"],
      tipo_usuario_censo: ["propietario", "delegado"],
    },
  },
} as const
