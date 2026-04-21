// Public OG share card renderer for listings — returns a 1200x630 PNG
// Uses @vercel/og (Satori under the hood) for edge runtime SVG-based rendering.
import { ImageResponse } from "https://deno.land/x/og_edge@0.0.6/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const typeEmoji: Record<string, string> = {
  notes_books: '📚',
  room_rent: '🪑',
  home_tuition: '🎓',
  coaching: '🏫',
  find_partner: '🤝',
  service: '🔧',
  school: '🏫',
};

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

    const { data: listing } = await supabase
      .from('listings')
      .select('title, price, image_url, image_urls, type, area, city')
      .eq('id', id)
      .maybeSingle();

    const title = listing?.title || 'Navadhyay';
    const price = listing?.price;
    const photo = (Array.isArray(listing?.image_urls) && listing!.image_urls[0]) || listing?.image_url || null;
    const emoji = typeEmoji[listing?.type || ''] || '📦';
    const location = [listing?.area, listing?.city].filter(Boolean).join(' · ') || 'India';
    const priceText = price === null || price === undefined ? '' : Number(price) === 0 ? 'FREE 🎁' : `₹${price}`;

    return new ImageResponse(
      (
        <div
          style={{
            width: '1200px',
            height: '630px',
            display: 'flex',
            background: 'linear-gradient(135deg, #0a1530 0%, #122050 60%, #1a2c5c 100%)',
            position: 'relative',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Gold corner accent */}
          <div style={{
            position: 'absolute', top: 0, right: 0, width: '320px', height: '320px',
            background: 'radial-gradient(circle at top right, rgba(251,191,36,0.25), transparent 70%)',
            display: 'flex',
          }} />

          {/* Left: photo */}
          <div style={{
            width: '540px', height: '540px', margin: '45px 0 45px 45px',
            borderRadius: '32px', overflow: 'hidden', display: 'flex',
            background: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
          }}>
            {photo ? (
              <img src={photo} width={540} height={540} style={{ objectFit: 'cover' }} />
            ) : (
              <div style={{ fontSize: '180px', display: 'flex' }}>{emoji}</div>
            )}
          </div>

          {/* Right: text */}
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            padding: '60px 60px 50px 50px',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{
                display: 'flex', alignSelf: 'flex-start', padding: '8px 18px', borderRadius: '999px',
                background: 'rgba(251,191,36,0.18)', color: '#fcd34d', fontSize: '20px', fontWeight: 600,
                marginBottom: '24px',
              }}>
                {emoji} {(listing?.type || 'listing').replace(/_/g, ' ')}
              </div>
              <div style={{
                fontSize: '60px', fontWeight: 800, color: 'white', lineHeight: 1.1,
                display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden',
              }}>{title}</div>
              {priceText && (
                <div style={{
                  display: 'flex', alignSelf: 'flex-start', marginTop: '28px',
                  padding: '14px 28px', borderRadius: '20px',
                  background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                  color: '#1a1a1a', fontSize: '40px', fontWeight: 800,
                }}>{priceText}</div>
              )}
              <div style={{
                marginTop: '24px', color: '#cbd5e1', fontSize: '24px', display: 'flex',
              }}>📍 {location}</div>
            </div>

            {/* Footer brand */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '20px' }}>
              <div style={{
                width: '52px', height: '52px', borderRadius: '14px', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#0a1530',
                fontWeight: 900, fontSize: '28px',
              }}>N</div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ color: 'white', fontSize: '26px', fontWeight: 700 }}>Navadhyay</div>
                <div style={{ color: '#94a3b8', fontSize: '16px' }}>Find · Learn · Earn</div>
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200, height: 630,
        headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
      }
    );
  } catch (e) {
    console.error('og-listing-card error', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
