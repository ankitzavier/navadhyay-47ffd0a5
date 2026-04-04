

# Enable Billing Reminder Cron Job

## What's Already Done
All the notification infrastructure is fully implemented:
- Notifications table with RLS and realtime
- NotificationBell component in both admin and student headers
- Membership approval/rejection triggers notifications to students
- `send-billing-reminders` edge function deployed

## What's Missing
The **daily cron schedule** to automatically invoke the billing reminders edge function. Without this, billing reminders never fire.

## Implementation

### Step 1: Enable pg_cron and pg_net extensions
Database migration to enable the required Postgres extensions for scheduled HTTP calls.

### Step 2: Create the cron job
Use the Supabase insert tool (not migration, since it contains project-specific URLs/keys) to schedule a daily invocation:
```sql
SELECT cron.schedule(
  'daily-billing-reminders',
  '0 9 * * *',  -- every day at 9:00 AM UTC
  $$
  SELECT net.http_post(
    url := 'https://hnnjnwtwxubyowepjjki.supabase.co/functions/v1/send-billing-reminders',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhubmpud3R3eHVieW93ZXBqamtpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxOTUyODEsImV4cCI6MjA5MDc3MTI4MX0.KDB2Xf8ZNVGgLXUKVjMg-uEzj6vF5mpRJIFhT2o_0xk"}'::jsonb,
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
```

This runs daily at 9 AM UTC, checking for memberships expiring within 3 days and creating notification records for affected users.

### Files Changed
- One database migration: enable `pg_cron` and `pg_net` extensions
- One data insert: schedule the cron job

No code changes needed — everything else is already wired up.

