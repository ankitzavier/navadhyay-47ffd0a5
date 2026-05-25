// AI helper that generates a listing title + description + suggested category + price hint + tags + safety check from a photo URL.
// Book-aware: reads cover text (title, author, edition, subject) via OCR for one-tap listing.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { image_url } = await req.json();
    if (!image_url || typeof image_url !== 'string') {
      return new Response(JSON.stringify({ error: 'image_url required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'LOVABLE_API_KEY not configured' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const resp = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Use Pro tier for better OCR on book covers (title, author, edition text)
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You help Indian students list items (especially BOOKS & STUDY MATERIAL) on a peer-to-peer marketplace called Navadhyay. Look carefully at the photo and READ all visible text on book covers / notes / packaging using OCR — title, author, publisher, edition, class/subject, year. Build an honest, friendly, scannable listing in plain English (no hype, no emojis in title).

Categories allowed: notes_books (books, notes, magazines, study material), room_rent (room/PG), home_tuition (tutor/teacher service), find_partner (study partner).

If photo shows weapons, drugs, alcohol, cigarettes, nudity, gore, or anything illegal in India → mark is_unsafe true.`,
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Generate a listing for this item. Be specific — extract real text from the image.

For BOOKS specifically:
- title: "<Book name> — <Class/Subject> (<Edition/Year if visible>)" — max 70 chars
- description: 2-3 short lines covering: author/publisher, edition, class/subject, visible condition (new / good / used), and 1 selling point. Max 220 chars.
- price_hint: fair INR resale price for a used book (typically 40-60% of MRP if visible, else estimate)
- tags: 2-4 tags like ["NCERT", "Class 12", "Physics", "Used"]
- suggested_category: notes_books

For other items: use sensible title + description, suggested_category from allowed list.

Return everything via the create_listing_draft tool.`,
              },
              { type: 'image_url', image_url: { url: image_url } },
            ],
          },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'create_listing_draft',
              description: 'Return a marketplace listing draft based on the photo.',
              parameters: {
                type: 'object',
                properties: {
                  title: { type: 'string', description: 'Product title with key details, max 70 chars' },
                  description: { type: 'string', description: '2-3 line description with author/edition/condition, max 220 chars' },
                  suggested_category: {
                    type: 'string',
                    enum: ['notes_books', 'room_rent', 'home_tuition', 'find_partner'],
                  },
                  price_hint: { type: ['number', 'null'], description: 'Fair INR price (used book ~40-60% of MRP), or null' },
                  tags: { type: 'array', items: { type: 'string' }, description: '2-4 short tags like NCERT, Class 12, Physics, Used' },
                  is_unsafe: { type: 'boolean', description: 'True if photo shows weapons, drugs, alcohol, adult content, or illegal items' },
                  unsafe_reason: { type: ['string', 'null'], description: 'Short reason if unsafe, else null' },
                },
                required: ['title', 'description', 'suggested_category', 'is_unsafe'],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: 'function', function: { name: 'create_listing_draft' } },
      }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: 'Rate limit, try again in a moment' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: 'AI credits exhausted' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (!resp.ok) {
      const text = await resp.text();
      return new Response(JSON.stringify({ error: 'AI call failed', detail: text }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const data = await resp.json();
    const toolCall = data?.choices?.[0]?.message?.tool_calls?.[0];
    let parsed: { title?: string; description?: string; suggested_category?: string; price_hint?: number | null; tags?: string[]; is_unsafe?: boolean; unsafe_reason?: string | null } = {};
    if (toolCall?.function?.arguments) {
      try { parsed = JSON.parse(toolCall.function.arguments); } catch { /* ignore */ }
    }
    if (!parsed.title) {
      const fallback = data?.choices?.[0]?.message?.content || '';
      parsed = { title: fallback.slice(0, 70), description: fallback.slice(0, 220), suggested_category: 'notes_books', is_unsafe: false };
    }

    return new Response(JSON.stringify(parsed), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
