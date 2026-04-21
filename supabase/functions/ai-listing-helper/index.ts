// AI helper that generates a listing title + description + suggested category + price hint + tags + safety check from a photo URL.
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
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'You help Indian students list items for sale on a peer-to-peer marketplace. Look at the photo and produce a short, honest, friendly listing in plain English (no hype). Categories: notes_books, room_rent, home_tuition, coaching, find_partner. Also flag the photo as unsafe if it shows: weapons/guns, drugs/syringes, alcohol/cigarettes, nudity/adult content, gore, or anything illegal in India.',
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Generate a listing for this item. Title under 60 chars. Description 1-2 short sentences (under 160 chars). Suggest a fair INR price if it is a clearly priced object (book, calculator, gadget) — otherwise null. 2-3 short tags. And mark is_unsafe true with reason if the photo violates safety rules.' },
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
                  title: { type: 'string', description: 'Short product title, max 60 chars' },
                  description: { type: 'string', description: 'One- or two-line description, max 160 chars' },
                  suggested_category: {
                    type: 'string',
                    enum: ['notes_books', 'room_rent', 'home_tuition', 'coaching', 'find_partner'],
                  },
                  price_hint: { type: ['number', 'null'], description: 'Rough fair price in INR, or null if not applicable' },
                  tags: { type: 'array', items: { type: 'string' }, description: '2-3 short tags' },
                  is_unsafe: { type: 'boolean', description: 'True if photo shows weapons, drugs, alcohol, adult content, or anything illegal' },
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
      parsed = { title: fallback.slice(0, 60), description: fallback.slice(0, 160), suggested_category: 'notes_books', is_unsafe: false };
    }

    return new Response(JSON.stringify(parsed), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
