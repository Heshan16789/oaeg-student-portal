# OAEG portal implementation - first slice

## Included
- Supabase browser client using the existing public URL and anon/publishable key.
- Registration form now calls Supabase Auth `signUp` and sends the form fields as user metadata.
- The SQL migration extends `student_applications` and replaces `handle_new_user()` so the existing Auth trigger creates a pending profile and pending application.
- Login now uses Supabase Auth and checks `profiles.approval_status` before allowing navigation to the dashboard.
- Forgot-password now requests a Supabase reset email.
- Admin review RPC derives the reviewer from `auth.uid()` and permits only approved/rejected decisions by an admin.

## Apply in this order
1. Back up the Supabase project/database.
2. In Supabase SQL Editor, run `supabase/migrations/202612030001_registration_and_admin_review.sql`.
3. Install dependencies with `npm install` (this adds `@supabase/supabase-js`).
4. Ensure `.env.local` has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never put a service-role key in a `NEXT_PUBLIC_` variable.
5. Run `npm run build` and test registration with a new test email.

## Important remaining work
- The current dashboard is still a static UI and must be replaced with session/profile-backed data and server-side route protection before production use.
- Admin application list UI and email delivery are not included in this first slice.
- Configure Supabase Auth email templates/SMTP and allowed redirect URLs for local and production domains.
- Ensure the existing `auth.users` trigger still points to `public.handle_new_user()`; this migration replaces the function body but does not create or alter the trigger.
- The existing `sync_application_status()` trigger is retained. It synchronizes profile status and writes review history when the RPC changes the application status.
