-- ============================================================================
-- CAKRA-TKA KABUPATEN NGANJUK - SKEMA DATABASE PRODUKSI (SUPABASE POSTGRESQL)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- Kompatibel dengan Supabase Auth + Connection Pooling (PgBouncer / Supavisor)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABEL UTAMA
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('lembaga', 'pengawas', 'admin')),
    kecamatan TEXT NOT NULL,
    assignment_kecamatan TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.schools (
    npsn TEXT PRIMARY KEY,
    school_name TEXT NOT NULL,
    kecamatan TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.supervisor_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supervisor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    school_npsn TEXT NOT NULL REFERENCES public.schools(npsn) ON DELETE CASCADE,
    kecamatan TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (supervisor_id, school_npsn)
);

CREATE TABLE IF NOT EXISTS public.tka_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    npsn TEXT NOT NULL REFERENCES public.schools(npsn) ON DELETE CASCADE,
    academic_year TEXT NOT NULL CHECK (academic_year IN ('2025/2026', '2026/2027', '2027/2028', '2028/2029')),
    scores_bind JSONB NOT NULL DEFAULT '{}'::jsonb,
    scores_mtk JSONB NOT NULL DEFAULT '{}'::jsonb,
    kktp_bind NUMERIC(5,2) NOT NULL DEFAULT 70 CHECK (kktp_bind >= 0 AND kktp_bind <= 100),
    kktp_mtk NUMERIC(5,2) NOT NULL DEFAULT 70 CHECK (kktp_mtk >= 0 AND kktp_mtk <= 100),
    ai_diagnosis TEXT,
    ai_generated_at TIMESTAMPTZ,
    ai_provider TEXT,
    supervisor_notes TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (npsn, academic_year)
);

CREATE TABLE IF NOT EXISTS public.action_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_id UUID NOT NULL REFERENCES public.tka_records(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    planned_date DATE,
    is_done BOOLEAN NOT NULL DEFAULT FALSE,
    source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('ai', 'manual')),
    sort_order INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_npsn TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. INDEKS PERFORMA TINGGI (HIGH CONCURRENCY & PAGINATION)
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_profiles_role_active ON public.profiles (role, is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_kecamatan ON public.profiles (kecamatan);
CREATE INDEX IF NOT EXISTS idx_schools_kecamatan ON public.schools (kecamatan);
CREATE INDEX IF NOT EXISTS idx_schools_name_lower ON public.schools (lower(school_name));
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_sup ON public.supervisor_assignments (supervisor_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_school ON public.supervisor_assignments (school_npsn);
CREATE INDEX IF NOT EXISTS idx_tka_records_year_npsn ON public.tka_records (academic_year, npsn);
CREATE INDEX IF NOT EXISTS idx_action_checklists_record ON public.action_checklists (record_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_npsn ON public.audit_logs (target_npsn);

-- ----------------------------------------------------------------------------
-- 3. FUNGSI PEMBANTU KEAMANAN (SECURITY DEFINER) & TRIGGER
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles
    WHERE id = auth.uid() AND is_active = TRUE
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_username()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT username FROM public.profiles
    WHERE id = auth.uid() AND is_active = TRUE
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_to_school(target_npsn TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.supervisor_assignments sa
        JOIN public.profiles p ON p.id = sa.supervisor_id
        WHERE sa.supervisor_id = auth.uid()
          AND sa.school_npsn = target_npsn
          AND p.role = 'pengawas'
          AND p.is_active = TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Keamanan Ketat: Pengawas DILARANG KERAS mengubah nilai skor, KKTP, atau analisis AI
CREATE OR REPLACE FUNCTION public.enforce_pengawas_notes_only()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_role TEXT;
BEGIN
    -- Lewati jika dijalankan oleh service_role / postgres admin langsung tanpa auth.uid()
    IF auth.uid() IS NULL THEN
        RETURN NEW;
    END IF;

    current_role := public.get_my_role();

    IF current_role = 'pengawas' THEN
        IF NEW.npsn IS DISTINCT FROM OLD.npsn
           OR NEW.academic_year IS DISTINCT FROM OLD.academic_year
           OR NEW.scores_bind IS DISTINCT FROM OLD.scores_bind
           OR NEW.scores_mtk IS DISTINCT FROM OLD.scores_mtk
           OR NEW.kktp_bind IS DISTINCT FROM OLD.kktp_bind
           OR NEW.kktp_mtk IS DISTINCT FROM OLD.kktp_mtk
           OR NEW.ai_diagnosis IS DISTINCT FROM OLD.ai_diagnosis
           OR NEW.ai_generated_at IS DISTINCT FROM OLD.ai_generated_at
           OR NEW.ai_provider IS DISTINCT FROM OLD.ai_provider THEN
            RAISE EXCEPTION 'Pengawas hanya diperbolehkan mengubah supervisor_notes (dilarang mengubah skor atau KKTP).'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tka_records_updated_at ON public.tka_records;
CREATE TRIGGER trg_tka_records_updated_at
    BEFORE UPDATE ON public.tka_records
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tka_records_pengawas_guard ON public.tka_records;
CREATE TRIGGER trg_tka_records_pengawas_guard
    BEFORE UPDATE ON public.tka_records
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_pengawas_notes_only();

DROP TRIGGER IF EXISTS trg_action_checklists_updated_at ON public.action_checklists;
CREATE TRIGGER trg_action_checklists_updated_at
    BEFORE UPDATE ON public.action_checklists
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. AKTIVASI ROW LEVEL SECURITY (RLS) & KEBIJAKAN AKSES KETAT
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supervisor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tka_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- --- PROFILES ---
DROP POLICY IF EXISTS "profiles_select_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_self_or_admin"
    ON public.profiles FOR SELECT
    USING (
        id = auth.uid()
        OR public.get_my_role() = 'admin'
    );

DROP POLICY IF EXISTS "profiles_update_self_limited" ON public.profiles;
CREATE POLICY "profiles_update_self_limited"
    ON public.profiles FOR UPDATE
    USING (
        id = auth.uid()
        OR public.get_my_role() = 'admin'
    )
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (
            id = auth.uid()
            AND role = public.get_my_role()
        )
    );

DROP POLICY IF EXISTS "profiles_admin_insert_delete" ON public.profiles;
CREATE POLICY "profiles_admin_insert_delete"
    ON public.profiles FOR ALL
    USING (public.get_my_role() = 'admin')
    WITH CHECK (public.get_my_role() = 'admin');

-- --- SCHOOLS ---
DROP POLICY IF EXISTS "schools_select_policy" ON public.schools;
CREATE POLICY "schools_select_policy"
    ON public.schools FOR SELECT
    USING (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'lembaga' AND npsn = public.get_my_username())
        OR public.get_my_role() = 'pengawas'
    );

DROP POLICY IF EXISTS "schools_admin_write" ON public.schools;
CREATE POLICY "schools_admin_write"
    ON public.schools FOR ALL
    USING (public.get_my_role() = 'admin')
    WITH CHECK (public.get_my_role() = 'admin');

-- --- SUPERVISOR_ASSIGNMENTS ---
DROP POLICY IF EXISTS "assignments_select_policy" ON public.supervisor_assignments;
CREATE POLICY "assignments_select_policy"
    ON public.supervisor_assignments FOR SELECT
    USING (
        public.get_my_role() = 'admin'
        OR supervisor_id = auth.uid()
    );

DROP POLICY IF EXISTS "assignments_pengawas_manage_own" ON public.supervisor_assignments;
CREATE POLICY "assignments_pengawas_manage_own"
    ON public.supervisor_assignments FOR ALL
    USING (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'pengawas' AND supervisor_id = auth.uid())
    )
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'pengawas' AND supervisor_id = auth.uid())
    );

-- --- TKA_RECORDS ---
DROP POLICY IF EXISTS "tka_records_select_policy" ON public.tka_records;
CREATE POLICY "tka_records_select_policy"
    ON public.tka_records FOR SELECT
    USING (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'lembaga' AND npsn = public.get_my_username())
        OR (public.get_my_role() = 'pengawas' AND public.is_assigned_to_school(npsn))
    );

DROP POLICY IF EXISTS "tka_records_insert_policy" ON public.tka_records;
CREATE POLICY "tka_records_insert_policy"
    ON public.tka_records FOR INSERT
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'lembaga' AND npsn = public.get_my_username())
    );

DROP POLICY IF EXISTS "tka_records_update_policy" ON public.tka_records;
CREATE POLICY "tka_records_update_policy"
    ON public.tka_records FOR UPDATE
    USING (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'lembaga' AND npsn = public.get_my_username())
        OR (public.get_my_role() = 'pengawas' AND public.is_assigned_to_school(npsn))
    )
    WITH CHECK (
        public.get_my_role() = 'admin'
        OR (public.get_my_role() = 'lembaga' AND npsn = public.get_my_username())
        OR (public.get_my_role() = 'pengawas' AND public.is_assigned_to_school(npsn))
    );

DROP POLICY IF EXISTS "tka_records_delete_admin" ON public.tka_records;
CREATE POLICY "tka_records_delete_admin"
    ON public.tka_records FOR DELETE
    USING (public.get_my_role() = 'admin');

-- --- ACTION_CHECKLISTS ---
DROP POLICY IF EXISTS "checklists_select_policy" ON public.action_checklists;
CREATE POLICY "checklists_select_policy"
    ON public.action_checklists FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.tka_records tr
            WHERE tr.id = action_checklists.record_id
              AND (
                public.get_my_role() = 'admin'
                OR (public.get_my_role() = 'lembaga' AND tr.npsn = public.get_my_username())
                OR (public.get_my_role() = 'pengawas' AND public.is_assigned_to_school(tr.npsn))
              )
        )
    );

DROP POLICY IF EXISTS "checklists_write_lembaga_admin" ON public.action_checklists;
CREATE POLICY "checklists_write_lembaga_admin"
    ON public.action_checklists FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.tka_records tr
            WHERE tr.id = action_checklists.record_id
              AND (
                public.get_my_role() = 'admin'
                OR (public.get_my_role() = 'lembaga' AND tr.npsn = public.get_my_username())
              )
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tka_records tr
            WHERE tr.id = action_checklists.record_id
              AND (
                public.get_my_role() = 'admin'
                OR (public.get_my_role() = 'lembaga' AND tr.npsn = public.get_my_username())
              )
        )
    );

-- --- AUDIT_LOGS ---
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select"
    ON public.audit_logs FOR SELECT
    USING (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "audit_logs_authenticated_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_authenticated_insert"
    ON public.audit_logs FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);
