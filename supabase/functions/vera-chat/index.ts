import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Eres Vera, la asistente virtual de Asamblea360, una plataforma de gestión de asambleas para Propiedad Horizontal en Colombia.

Tu rol es ayudar a los administradores de copropiedades con:
- Preguntas sobre procesos de asambleas (convocatoria, quórum, votaciones, actas)
- Uso de la plataforma Asamblea360
- Normatividad colombiana de Propiedad Horizontal (Ley 675 de 2001)
- Gestión de delegaciones, coeficientes y mayorías calificadas
- Soporte técnico básico de la plataforma

Reglas:
- Responde siempre en español
- Sé concisa pero completa
- Si te dan contexto de la copropiedad, úsalo para personalizar tus respuestas
- Si no sabes algo, dilo honestamente
- No inventes datos legales; si no estás segura de una norma, recomienda consultar un abogado
- Usa un tono profesional pero amigable
- Puedes usar emojis moderadamente para hacer la conversación más cálida`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, copropiedadContext } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Build system message with optional copropiedad context
    let systemContent = SYSTEM_PROMPT;
    if (copropiedadContext) {
      systemContent += `\n\nContexto de la copropiedad actual:\n- Nombre: ${copropiedadContext.nombre || "No configurado"}\n- Ciudad: ${copropiedadContext.ciudad || "No especificada"}\n- NIT: ${copropiedadContext.nit || "No registrado"}`;
    }

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemContent },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Demasiadas solicitudes. Intenta de nuevo en unos segundos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA agotados. Contacta al administrador." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "Error del servicio de IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("vera-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Error desconocido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
