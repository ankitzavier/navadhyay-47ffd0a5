// Public OG share card renderer for listings — returns a 1200x630 PNG
import React from "https://esm.sh/react@18.3.1";
import { ImageResponse } from "https://deno.land/x/og_edge@0.0.6/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const typeEmoji: Record<string, string> = {
  notes_books: '📚', room_rent: '🪑', home_tuition: '🎓',
  coaching: '🏫', find_partner: '🤝', service: '🔧', school: '🏫',
};

const h = React.createElement;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return new Response(JSON.stringify({ error: 'id required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Only render OG cards for approved, non-flagged listings (matches public visibility).
    // hide_contact / hide_address are not filtered here because OG cards only render
    // title, price, image, type, area, city — never contact details or street address.
    const { data: listing } = await supabase
      .from('listings')
      .select('title, price, image_url, image_urls, type, area, city')
      .eq('id', id)
      .eq('approval_status', 'approved')
      .eq('flagged', false)
      .maybeSingle();

    const title = listing?.title || 'Navadhyay';
    const price = listing?.price;
    const photo = (Array.isArray(listing?.image_urls) && listing!.image_urls[0]) || listing?.image_url || null;
    const emoji = typeEmoji[listing?.type || ''] || '📦';
    const location = [listing?.area, listing?.city].filter(Boolean).join(' · ') || 'India';
    const priceText = price === null || price === undefined ? '' : Number(price) === 0 ? 'FREE 🎁' : `₹${price}`;

    const tree = h('div', {
      style: {
        width: '1200px', height: '630px', display: 'flex',
        background: 'linear-gradient(135deg, #0a1530 0%, #122050 60%, #1a2c5c 100%)',
        position: 'relative', fontFamily: 'sans-serif',
      },
    },
      h('div', { style: {
        position: 'absolute', top: 0, right: 0, width: '320px', height: '320px',
        background: 'radial-gradient(circle at top right, rgba(251,191,36,0.25), transparent 70%)',
        display: 'flex',
      }}),
      h('div', { style: {
        width: '540px', height: '540px', margin: '45px 0 45px 45px',
        borderRadius: '32px', overflow: 'hidden', display: 'flex',
        background: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
      }},
        photo
          ? h('img', { src: photo, width: 540, height: 540, style: { objectFit: 'cover' } })
          : h('div', { style: { fontSize: '180px', display: 'flex' } }, emoji)
      ),
      h('div', { style: {
        flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: '60px 60px 50px 50px',
      }},
        h('div', { style: { display: 'flex', flexDirection: 'column' } },
          h('div', { style: {
            display: 'flex', alignSelf: 'flex-start', padding: '8px 18px', borderRadius: '999px',
            background: 'rgba(251,191,36,0.18)', color: '#fcd34d', fontSize: '20px', fontWeight: 600,
            marginBottom: '24px',
          }}, `${emoji} ${(listing?.type || 'listing').replace(/_/g, ' ')}`),
          h('div', { style: {
            fontSize: '60px', fontWeight: 800, color: 'white', lineHeight: 1.1, display: 'flex',
          }}, title.length > 80 ? title.slice(0, 78) + '…' : title),
          priceText && h('div', { style: {
            display: 'flex', alignSelf: 'flex-start', marginTop: '28px',
            padding: '14px 28px', borderRadius: '20px',
            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
            color: '#1a1a1a', fontSize: '40px', fontWeight: 800,
          }}, priceText),
          h('div', { style: {
            marginTop: '24px', color: '#cbd5e1', fontSize: '24px', display: 'flex',
          }}, `📍 ${location}`),
        ),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', marginTop: '20px' } },
          h('div', { style: {
            width: '52px', height: '52px', borderRadius: '14px', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#0a1530',
            fontWeight: 900, fontSize: '28px',
          }}, 'N'),
          h('div', { style: { display: 'flex', flexDirection: 'column' } },
            h('div', { style: { color: 'white', fontSize: '26px', fontWeight: 700 } }, 'Navadhyay'),
            h('div', { style: { color: '#94a3b8', fontSize: '16px' } }, 'Find · Learn · Earn'),
          ),
        ),
      ),
    );

    return new ImageResponse(tree, {
      width: 1200, height: 630,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
    });
  } catch (e) {
    console.error('og-listing-card error', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
