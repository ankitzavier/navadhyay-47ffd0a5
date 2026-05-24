import { createClient } from 'npm:@supabase/supabase-js@2';
import { type StripeEnv, createStripeClient, getWebhookSecret } from '../_shared/stripe.ts';

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

async function upsertSubscription(env: StripeEnv, subscriptionId: string) {
  const stripe = createStripeClient(env);
  const sub = await stripe.subscriptions.retrieve(subscriptionId, {
    expand: ['items.data.price'],
  });
  const userId = sub.metadata?.userId
    || (typeof sub.customer === 'string'
        ? (await stripe.customers.retrieve(sub.customer)).metadata?.userId
        : sub.customer.metadata?.userId);
  if (!userId) {
    console.warn('No userId for subscription', subscriptionId);
    return;
  }

  const item = sub.items.data[0];
  const price = item?.price;
  const priceId = price?.lookup_key || price?.id || null;
  const productId = typeof price?.product === 'string' ? price.product : price?.product?.id || null;
  const periodEnd = (item?.current_period_end ?? (sub as any).current_period_end) as number | undefined;

  const row = {
    user_id: userId,
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    price_id: priceId,
    product_id: productId,
    status: sub.status,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end ?? false,
    trial_end: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
    environment: env,
    updated_at: new Date().toISOString(),
  };

  await supabaseAdmin
    .from('admin_subscriptions')
    .upsert(row, { onConflict: 'stripe_subscription_id' });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const url = new URL(req.url);
  const env = (url.searchParams.get('env') === 'live' ? 'live' : 'sandbox') as StripeEnv;
  const signature = req.headers.get('stripe-signature');
  if (!signature) return new Response('Missing signature', { status: 400 });

  const body = await req.text();
  const stripe = createStripeClient(env);

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, getWebhookSecret(env));
  } catch (err) {
    console.error('Webhook verification failed:', err);
    return new Response('Invalid signature', { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        if (session.subscription) {
          await upsertSubscription(env, session.subscription);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as any;
        await upsertSubscription(env, sub.id);
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error('Webhook handler error:', err);
    return new Response('Handler error', { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
