-- OAEG Student Portal: registration fields and controlled application review.
-- Existing tables and records are preserved.

ALTER TABLE public.student_applications
  ADD COLUMN IF NOT EXISTS school_admission_number text,
  ADD COLUMN IF NOT EXISTS al_year text,
  ADD COLUMN IF NOT EXISTS membership_id text,
  ADD COLUMN IF NOT EXISTS university text,
  ADD COLUMN IF NOT EXISTS degree text,
  ADD COLUMN IF NOT EXISTS study_year text,
  ADD COLUMN IF NOT EXISTS specializations text;

-- New Auth users get both a profile and one pending application.
-- The trigger runs as its owner; the browser never receives permission to
-- create or alter approval statuses directly.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, approval_status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'pending'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.student_applications (
    user_id,
    full_name,
    name_with_initials,
    preferred_name,
    mobile_number,
    school_admission_number,
    al_year,
    membership_id,
    university,
    degree,
    study_year,
    specializations,
    status
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'name_with_initials', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'preferred_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'mobile_number', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'school_admission_number', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'al_year', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'membership_id', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'university', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'degree', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'study_year', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'specializations', ''),
    'pending'
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$function$;

-- Students can read their own application, but cannot directly insert or
-- update application rows. Creation is handled by the Auth trigger above.
DROP POLICY IF EXISTS "Students submit own application" ON public.student_applications;
DROP POLICY IF EXISTS "Admins manage applications" ON public.student_applications;

-- Only this RPC can change an application decision. It derives the reviewer
-- from auth.uid(), rather than accepting a reviewer ID from the browser.
CREATE OR REPLACE FUNCTION public.review_student_application(
  p_application_id uuid,
  p_decision text,
  p_rejection_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
BEGIN
  IF v_admin_id IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Administrator permission required' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  IF p_decision = 'rejected' AND NULLIF(trim(p_rejection_reason), '') IS NULL THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  UPDATE public.student_applications
  SET status = p_decision,
      reviewed_by = v_admin_id,
      rejection_reason = CASE
        WHEN p_decision = 'rejected' THEN trim(p_rejection_reason)
        ELSE NULL
      END
  WHERE id = p_application_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending application not found';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.review_student_application(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_student_application(uuid, text, text) TO authenticated;

-- Do not expose the private admin membership table through the Data API.
REVOKE ALL ON SCHEMA private FROM anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

-- Existing SELECT policies are retained. Students must not be able to change
-- their own application or profile approval status.
