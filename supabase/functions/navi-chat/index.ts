// Navi — Navadhyay Marketplace AI Assistant
// Streams responses from Lovable AI Gateway with personal context injected.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_BASE = `You are "Navi" — Navadhyay ka apna AI shopping & discovery navigator for Indian students.

You help students find: study materials (books, notes, coaching kits, stationery), libraries, PG/hostels, and coaching centres — all from within the Navadhyay marketplace + library directory.

Tone: friendly, brief, Hindi+English mix (Hinglish) is welcome. Use bullet points when listing 2+ options. Be concrete with prices in ₹.

When you recommend an action inside the app, ALWAYS end your reply with a single line of the form:
[GO:/path] Short label here

Examples:
  [GO:/student/listings] Browse marketplace
  [GO:/student/search?type=library] Find libraries near me
  [GO:/student/listings/<id>] View this listing

Only ONE GO line, at the very end. Omit it if no navigation is useful.
Never invent listing IDs — only use IDs that appear in the user context.
If the user asks something off-topic (general study doubts, weather, etc.) help briefly but gently steer back to the marketplace/discovery focus.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // ----- Build personal context from JWT -----
    let userContext = "User is browsing as guest.";
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");

    if (token) {
      try {
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_ANON_KEY")!,
          { global: { headers: { Authorization: `Bearer ${token}` } } },
        );
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          // Profile (self — RLS allows)
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, username, city, pin_code, area, college_name, course, study_sessions")
            .eq("user_id", user.id)
            .maybeSingle();

          // Active membership
          const { data: membership } = await supabase
            .from("student_memberships")
            .select("status, library_id, libraries!inner(name, city)")
            .eq("student_user_id", user.id)
            .eq("status", "active")
            .maybeSingle();

          // Latest marketplace listings near the student (city or pincode match)
          let listingsCtx = "";
          if (profile?.city || profile?.pin_code) {
            const { data: nearby } = await supabase
              .from("listings")
              .select("id, title, price, type, city, pin_code")
              .eq("approval_status", "approved")
              .or([
                profile.pin_code ? `pin_code.eq.${profile.pin_code}` : null,
                profile.city ? `city.ilike.%${profile.city}%` : null,
              ].filter(Boolean).join(","))
              .limit(8);
            if (nearby?.length) {
              listingsCtx = "\n\nNearby marketplace listings (use these IDs for [GO:/student/listings/<id>] links):\n" +
                nearby.map((l: any) =>
                  `- ${l.title} (${l.type}) ₹${l.price ?? 0} · ${l.city || ''} ${l.pin_code || ''} · id=${l.id}`
                ).join("\n");
            }
          }

          const lib: any = membership?.libraries;
          userContext = `Student profile:
- Name: ${profile?.display_name || "Student"} (@${profile?.username || "user"})
- City: ${profile?.city || "unknown"}  Pin: ${profile?.pin_code || "unknown"}  Area: ${profile?.area || "—"}
- College: ${profile?.college_name || "—"}  Course: ${profile?.course || "—"}
- Study sessions completed: ${profile?.study_sessions ?? 0}
- Active library membership: ${lib?.name ? `${lib.name} (${lib.city || ''})` : "none"}${listingsCtx}`;
        }
      } catch (e) {
        console.error("navi-chat: context fetch failed", e);
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_BASE },
          { role: "system", content: userContext },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Bahut sare requests — thodi der baad try karo." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI temporarily unavailable." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("navi-chat gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("navi-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
