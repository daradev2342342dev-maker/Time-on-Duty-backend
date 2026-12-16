-- ============================================================================
-- EMSCV - Complete CV Form Management System
-- Migration 001: Initial Schema, Sequences, Triggers, RLS, Realtime & Seed
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Sequence & Concurrency-Safe Application ID Generator (Never Reused)
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.application_number_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE OR REPLACE FUNCTION public.generate_application_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    v_year TEXT;
    v_seq BIGINT;
BEGIN
    v_year := to_char(timezone('Asia/Phnom_Penh', now()), 'YYYY');
    v_seq := nextval('public.application_number_seq');
    RETURN 'CV-' || v_year || '-' || lpad(v_seq::TEXT, 4, '0');
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Admin Users Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT 'Administrator',
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'reviewer')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Applications Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_number TEXT UNIQUE NOT NULL DEFAULT public.generate_application_number(),
    name TEXT NOT NULL,
    applicant_id TEXT NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
    additional_info TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    play_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'UNDER REVIEW')),
    registration_date TEXT NOT NULL DEFAULT to_char(timezone('Asia/Phnom_Penh', now()), 'DD/MM/YYYY'),
    registration_time TEXT NOT NULL DEFAULT to_char(timezone('Asia/Phnom_Penh', now()), 'HH24:MI:SS'),
    reviewed_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Preserve original registration timestamps on update; always update updated_at
CREATE OR REPLACE FUNCTION public.handle_application_timestamps()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.created_at := now();
        NEW.updated_at := now();
        NEW.registration_date := to_char(timezone('Asia/Phnom_Penh', NEW.created_at), 'DD/MM/YYYY');
        NEW.registration_time := to_char(timezone('Asia/Phnom_Penh', NEW.created_at), 'HH24:MI:SS');
    ELSIF TG_OP = 'UPDATE' THEN
        NEW.created_at := OLD.created_at;
        NEW.registration_date := OLD.registration_date;
        NEW.registration_time := OLD.registration_time;
        NEW.application_number := OLD.application_number;
        NEW.updated_at := now();
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_applications_timestamps ON public.applications;
CREATE TRIGGER trg_applications_timestamps
    BEFORE INSERT OR UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_application_timestamps();

-- ----------------------------------------------------------------------------
-- 4. Attendance Records Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
    check_in_time TIMESTAMPTZ,
    check_out_time TIMESTAMPTZ,
    interview_start_time TIMESTAMPTZ,
    interview_end_time TIMESTAMPTZ,
    duration_minutes INTEGER DEFAULT 0,
    notes TEXT DEFAULT '',
    recorded_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. Dynamic Form Builder Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.form_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_key TEXT UNIQUE NOT NULL,
    label_en TEXT NOT NULL,
    label_km TEXT NOT NULL DEFAULT '',
    field_type TEXT NOT NULL CHECK (field_type IN ('text', 'textarea', 'radio', 'select', 'checkbox', 'date', 'time', 'name_id', 'contact')),
    placeholder_en TEXT DEFAULT '',
    placeholder_km TEXT DEFAULT '',
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.form_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES public.form_questions(id) ON DELETE CASCADE,
    label_en TEXT NOT NULL,
    label_km TEXT NOT NULL DEFAULT '',
    value TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.application_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
    question_id UUID REFERENCES public.form_questions(id) ON DELETE SET NULL,
    question_label_snapshot TEXT NOT NULL,
    answer_value TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Activity Logs Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
    admin_email TEXT DEFAULT 'system',
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT DEFAULT '',
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. Indexes for Performance
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_applications_number ON public.applications(application_number);
CREATE INDEX IF NOT EXISTS idx_applications_applicant_id ON public.applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_created_at ON public.applications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_reg_date ON public.applications(registration_date);
CREATE INDEX IF NOT EXISTS idx_attendance_app_id ON public.attendance_records(application_id);
CREATE INDEX IF NOT EXISTS idx_form_questions_order ON public.form_questions(sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_form_options_question ON public.form_options(question_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_app_answers_app_id ON public.application_answers(application_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is an active admin
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.admin_users
        WHERE id = auth.uid() AND is_active = TRUE
    );
$$;

-- Applications: Public cannot read or modify other applicants' data.
-- Only active admins can SELECT/UPDATE/DELETE. Inserts go through backend service_role or authenticated admin.
CREATE POLICY "Admins can view all applications"
    ON public.applications FOR SELECT
    TO authenticated
    USING (public.is_active_admin());

CREATE POLICY "Admins can update applications"
    ON public.applications FOR UPDATE
    TO authenticated
    USING (public.is_active_admin());

CREATE POLICY "Admins can delete applications"
    ON public.applications FOR DELETE
    TO authenticated
    USING (public.is_active_admin());

-- Admin Users: Admins can read admin_users
CREATE POLICY "Admins can view admin_users"
    ON public.admin_users FOR SELECT
    TO authenticated
    USING (public.is_active_admin());

-- Attendance Records: Admins only
CREATE POLICY "Admins can manage attendance_records"
    ON public.attendance_records FOR ALL
    TO authenticated
    USING (public.is_active_admin())
    WITH CHECK (public.is_active_admin());

-- Form Questions & Options: Public can read active questions, Admins can manage all
CREATE POLICY "Public can read active form questions"
    ON public.form_questions FOR SELECT
    TO anon, authenticated
    USING (is_active = TRUE OR public.is_active_admin());

CREATE POLICY "Admins can manage form questions"
    ON public.form_questions FOR ALL
    TO authenticated
    USING (public.is_active_admin())
    WITH CHECK (public.is_active_admin());

CREATE POLICY "Public can read active form options"
    ON public.form_options FOR SELECT
    TO anon, authenticated
    USING (is_active = TRUE OR public.is_active_admin());

CREATE POLICY "Admins can manage form options"
    ON public.form_options FOR ALL
    TO authenticated
    USING (public.is_active_admin())
    WITH CHECK (public.is_active_admin());

-- Application Answers: Admins only
CREATE POLICY "Admins can view application answers"
    ON public.application_answers FOR SELECT
    TO authenticated
    USING (public.is_active_admin());

-- Activity Logs: Admins only
CREATE POLICY "Admins can view activity logs"
    ON public.activity_logs FOR SELECT
    TO authenticated
    USING (public.is_active_admin());

-- ----------------------------------------------------------------------------
-- 9. Enable Supabase Realtime
-- ----------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.applications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_records;

-- ----------------------------------------------------------------------------
-- 10. Seed Default Form Questions & Options
-- ----------------------------------------------------------------------------
INSERT INTO public.form_questions (question_key, label_en, label_km, field_type, is_required, sort_order, is_active, is_system)
VALUES
    ('name_id', 'Name & ID', 'ឈ្មោះ និង អត្តលេខ', 'name_id', TRUE, 1, TRUE, TRUE),
    ('gender', 'Gender', 'ភេទ', 'radio', TRUE, 2, TRUE, TRUE),
    ('additional_info', 'Additional Information', 'ព័ត៌មានបន្ថែម', 'textarea', FALSE, 3, TRUE, TRUE),
    ('contact_info', 'Contact Information', 'ព័ត៌មានទំនាក់ទំនង', 'contact', FALSE, 4, TRUE, TRUE),
    ('play_time', 'Play Time', 'រយៈពេលលេងក្នុងមួយថ្ងៃ', 'select', TRUE, 5, TRUE, TRUE)
ON CONFLICT (question_key) DO NOTHING;

-- Seed Gender Options
INSERT INTO public.form_options (question_id, label_en, label_km, value, sort_order, is_active)
SELECT id, v.label_en, v.label_km, v.value, v.sort_order, TRUE
FROM public.form_questions fq
CROSS JOIN (VALUES
    ('Male', 'ប្រុស', 'Male', 1),
    ('Female', 'ស្រី', 'Female', 2),
    ('Other', 'ផ្សេងៗ', 'Other', 3)
) AS v(label_en, label_km, value, sort_order)
WHERE fq.question_key = 'gender'
AND NOT EXISTS (SELECT 1 FROM public.form_options fo WHERE fo.question_id = fq.id);

-- Seed Play Time Options
INSERT INTO public.form_options (question_id, label_en, label_km, value, sort_order, is_active)
SELECT id, v.label_en, v.label_km, v.value, v.sort_order, TRUE
FROM public.form_questions fq
CROSS JOIN (VALUES
    ('1–2h', '1–2h', '1–2h', 1),
    ('2–3h', '2–3h', '2–3h', 2),
    ('3–4h', '3–4h', '3–4h', 3),
    ('4–5h', '4–5h', '4–5h', 4),
    ('5–6h', '5–6h', '5–6h', 5),
    ('6–7h', '6–7h', '6–7h', 6),
    ('7–8h', '7–8h', '7–8h', 7),
    ('8–9h', '8–9h', '8–9h', 8),
    ('9–10h', '9–10h', '9–10h', 9),
    ('10–11h', '10–11h', '10–11h', 10),
    ('11–12h', '11–12h', '11–12h', 11)
) AS v(label_en, label_km, value, sort_order)
WHERE fq.question_key = 'play_time'
AND NOT EXISTS (SELECT 1 FROM public.form_options fo WHERE fo.question_id = fq.id);

-- ----------------------------------------------------------------------------
-- 11. Schema & Table Grants for Supabase Roles
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT ON public.form_questions, public.form_options TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.applications, public.attendance_records, public.form_questions, public.form_options, public.application_answers, public.activity_logs, public.admin_users TO authenticated;

-- ----------------------------------------------------------------------------
-- 12. Link Super Admin (cyberfoxtopupkh@gmail.com) if already in auth.users
-- ----------------------------------------------------------------------------
INSERT INTO public.admin_users (id, email, full_name, role, is_active)
SELECT id, email, 'Super Admin', 'super_admin', TRUE
FROM auth.users
WHERE email = 'cyberfoxtopupkh@gmail.com'
ON CONFLICT (id) DO UPDATE SET role = 'super_admin', is_active = TRUE;
