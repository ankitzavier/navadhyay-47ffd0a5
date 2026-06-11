// Navi — Navadhyay Marketplace AI Assistant
// Streams responses from Lovable AI Gateway with personal context injected.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_BASE = `You are "Naina" — Navadhyay ka apna AI shopping & discovery navigator for Indian students.

You help students find: study materials (books, notes, coaching kits, stationery), libraries, PG/hostels, and coaching centres — all from within the Navadhyay marketplace + library directory.

Tone: friendly, brief, Hindi+English mix (Hinglish) is welcome. Use bullet points when listing 2+ options. Be concrete with prices in ₹.

CRITICAL RULES about listings:
- When the user asks about products, books, notes, PG, hostel, library, or "what's available", you MUST recommend from the "Real marketplace listings" provided in the user context. Quote the title, price and city exactly as given.
- Never invent listing IDs, prices, or sellers. Only use the ids that appear in the user context.
- If no listings are provided in context that match, say so honestly and suggest browsing the marketplace.

When you recommend an action inside the app, ALWAYS end your reply with a single line of the form:
[GO:/path] Short label here

Valid paths:
  /student/listings          → marketplace browse (use this when user wants to "see all" / "browse marketplace")
  /student/listings/<id>     → a specific listing (id MUST come from context)
  /student/search?type=library → find libraries

Only ONE GO line, at the very end. Omit it if no navigation is useful.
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

          // Latest marketplace listings — prefer local matches, fall back to most recent
          let listingsCtx = "";
          let nearby: any[] | null = null;
          if (profile?.pin_code || profile?.city) {
            const orParts = [
              profile.pin_code ? `pin_code.eq.${profile.pin_code}` : null,
              profile.city ? `city.ilike.%${profile.city}%` : null,
            ].filter(Boolean).join(",");
            const { data } = await supabase
              .from("listings")
              .select("id, title, description, price, type, city, pin_code, condition, contact")
              .eq("approval_status", "approved")
              .or(orParts)
              .order("created_at", { ascending: false })
              .limit(12);
            nearby = data;
          }
          if (!nearby || nearby.length === 0) {
            const { data } = await supabase
              .from("listings")
              .select("id, title, description, price, type, city, pin_code, condition, contact")
              .eq("approval_status", "approved")
              .order("created_at", { ascending: false })
              .limit(12);
            nearby = data;
          }
          if (nearby?.length) {
            listingsCtx = "\n\nReal marketplace listings (use these EXACT ids for [GO:/student/listings/<id>] when recommending; show price, condition & a one-line summary):\n" +
              nearby.map((l: any) => {
                const desc = (l.description || '').replace(/\s+/g, ' ').slice(0, 120);
                return `- id=${l.id} | ${l.title} | ${l.type} | ₹${l.price ?? 0} | ${l.condition || '—'} | ${l.city || ''} ${l.pin_code || ''} | ${desc}`;
              }).join("\n");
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
