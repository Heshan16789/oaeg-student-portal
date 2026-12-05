# OAEG Announcements feature

## Files
- `supabase/migrations/202612050001_announcements.sql`
- `components/AnnouncementManager.tsx`
- `components/PublishedAnnouncements.tsx`

## 1. Run the migration
Open Supabase Dashboard → SQL Editor, paste and run the migration.

It assumes your existing `public.is_current_user_admin()` RPC returns true only for authenticated administrators, and `public.profiles` contains `id` and `approval_status`.

## 2. Add the admin manager
In `app/dashboard/admin/AdminDashboard.tsx`:

Add this import:
```tsx
import AnnouncementManager from "../../../components/AnnouncementManager";
```

Find the main return's outer `<div className="min-h-screen ...">`. Inside its `<div className="mx-auto max-w-7xl space-y-8">`, render `<AnnouncementManager />` after the existing Application Review History section (before the closing `</div>`).

This preserves all existing admin application, student, and review management. For a cleaner admin UI, it can later become a dedicated sidebar tab.

## 3. Connect the student dashboard
In `app/dashboard/page.tsx`:

Add:
```tsx
import PublishedAnnouncements from "../../components/PublishedAnnouncements";
```

Remove the old hardcoded `const announcements = [...]` declaration.

Inside the `section === "Dashboard"` block, replace the existing Announcements `<section>...</section>` with:
```tsx
<PublishedAnnouncements />
```

## 4. Test
1. Sign in with an admin account.
2. Create a draft and confirm it appears only in admin management.
3. Publish an announcement with a cover image.
4. Sign in as an approved member and confirm it appears in Latest from OAEG.
5. Unpublish it and confirm it disappears for members.

## Notes
- No service-role key is used in the browser.
- The cover-image bucket is private; the member component creates short-lived signed URLs.
- `Read More` expands the complete article inline.
- Existing registration approval and email notification code is not changed.
