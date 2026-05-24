import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Restrict to master admin only — prevents abuse via authenticated user spamming notifications.
    // Cron / scheduled invocations should call with the service role key in the Authorization header.
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const isServiceRole = token && token === serviceRoleKey;

    if (!isServiceRole) {
      if (!authHeader.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user } } = await userClient.auth.getUser();
      if (!user || user.email !== "ankitzavier@gmail.com") {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);


    // Find members with subscription ending within 3 days
    const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    const { data: expiringMemberships } = await supabase
      .from('student_memberships')
      .select('id, student_user_id, end_date, libraries(name)')
      .eq('status', 'approved')
      .gte('end_date', today)
      .lte('end_date', threeDaysFromNow);

    if (expiringMemberships && expiringMemberships.length > 0) {
      const notifications = expiringMemberships.map((m: any) => ({
        user_id: m.student_user_id,
        title: 'Subscription Expiring Soon',
        message: `Your membership at ${m.libraries?.name || 'library'} expires on ${m.end_date}. Please renew to continue access.`,
        type: 'billing_reminder',
      }));

      await supabase.from('notifications').insert(notifications);
    }

    // Also check members table for admin-created members
    const { data: expiringMembers } = await supabase
      .from('members')
      .select('id, name, subscription_end, library_id, libraries(name, admin_id)')
      .eq('status', 'active')
      .gte('subscription_end', today)
      .lte('subscription_end', threeDaysFromNow);

    if (expiringMembers && expiringMembers.length > 0) {
      const adminNotifications = expiringMembers.map((m: any) => ({
        user_id: (m.libraries as any)?.admin_id,
        title: 'Member Subscription Expiring',
        message: `${m.name}'s subscription at ${(m.libraries as any)?.name || 'library'} expires on ${m.subscription_end}.`,
        type: 'billing_reminder',
      })).filter((n: any) => n.user_id);

      if (adminNotifications.length > 0) {
        await supabase.from('notifications').insert(adminNotifications);
      }
    }

    return new Response(JSON.stringify({ success: true, processed: (expiringMemberships?.length || 0) + (expiringMembers?.length || 0) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Billing reminder error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
