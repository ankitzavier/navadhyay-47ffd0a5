import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyWebhook, EventName, type PaddleEnv } from '../_shared/paddle.ts';

let _sb: ReturnType<typeof createClient> | null = null;
const sb = () => (_sb ??= createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!));

async function upsertFromSubscription(data: any, env: PaddleEnv) {
  const item = data.items?.[0];
  const priceId = item?.price?.importMeta?.externalId;
  const productId = item?.product?.importMeta?.externalId;
  if (!priceId || !productId) {
    console.warn('Skipping subscription: missing importMeta.externalId', data.id);
    return;
  }
  const row: Record<string, unknown> = {
    paddle_subscription_id: data.id,
    paddle_customer_id: data.customerId,
    price_id: priceId,
    product_id: productId,
    status: data.status,
    current_period_end: data.currentBillingPeriod?.endsAt ?? null,
    cancel_at_period_end: data.scheduledChange?.action === 'cancel',
    trial_end: data.status === 'trialing' ? (item?.trialDates?.endsAt ?? data.currentBillingPeriod?.endsAt ?? null) : null,
    environment: env,
    updated_at: new Date().toISOString(),
  };
  const userId = data.customData?.userId;
  if (userId) {
    row.user_id = userId;
    await sb().from('admin_subscriptions').upsert(row, { onConflict: 'paddle_subscription_id' });
  } else {
    await sb().from('admin_subscriptions').update(row).eq('paddle_subscription_id', data.id).eq('environment', env);
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const env: PaddleEnv = new URL(req.url).searchParams.get('env') === 'live' ? 'live' : 'sandbox';
  try {
    const event = await verifyWebhook(req, env);
    switch (event.eventType) {
      case EventName.SubscriptionCreated:
      case EventName.SubscriptionUpdated:
      case EventName.SubscriptionCanceled:
        await upsertFromSubscription(event.data, env);
        break;
      default:
        console.log('Unhandled event:', event.eventType);
    }
    return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error('Webhook error:', e);
    return new Response('Webhook error', { status: 400 });
  }
});
