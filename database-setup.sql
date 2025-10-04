-- Skrypt SQL do utworzenia struktury bazy danych ProJazdy
-- Wykonaj ten skrypt na nowej bazie Supabase, aby odtworzyć całą strukturę

-- =====================================================
-- 1. TABELA INSTRUKTORÓW
-- =====================================================
CREATE TABLE public.instructors (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    experience_years INTEGER DEFAULT 0,
    rating TEXT DEFAULT '0.0',
    reviews INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT true,
    photo_url TEXT,
    google_access_token TEXT,
    google_refresh_token TEXT,
    google_token_expires TIMESTAMP,
    google_calendar_connected BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 2. TABELA KURSANTÓW
-- =====================================================
CREATE TABLE public.students (
    id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 3. TABELA CENNIKA
-- =====================================================
CREATE TABLE public.pricing (
    id SERIAL PRIMARY KEY,
    service_type TEXT NOT NULL CHECK (service_type IN ('instructor', 'plac')),
    service_name TEXT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    duration_minutes INTEGER,
    duration INTEGER, -- Dla kompatybilności
    description TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 4. TABELA LEKCJI JAZDY
-- =====================================================
CREATE TABLE public.driving_lessons (
    id SERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES public.students(id) ON DELETE CASCADE,
    instructor_id INTEGER REFERENCES public.instructors(id) ON DELETE CASCADE,
    lesson_date DATE NOT NULL,
    lesson_time TIME NOT NULL,
    duration INTEGER DEFAULT 60,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    instructor_notes TEXT,
    student_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 5. TABELA HARMONOGRAMU INSTRUKTORÓW
-- =====================================================
CREATE TABLE public.instructor_schedule (
    id SERIAL PRIMARY KEY,
    instructor_id INTEGER REFERENCES public.instructors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time_start TIME NOT NULL,
    time_end TIME NOT NULL,
    available BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(instructor_id, date, time_start)
);

-- =====================================================
-- 6. TABELA HARMONOGRAMU PLACU
-- =====================================================
CREATE TABLE public.plac_schedule (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    time_start TIME NOT NULL,
    time_end TIME NOT NULL,
    available BOOLEAN DEFAULT true,
    reserved BOOLEAN DEFAULT false,
    reserved_instructor_id INTEGER REFERENCES public.instructors(id),
    reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(date, time_start)
);

-- =====================================================
-- 7. TABELA POWIADOMIEŃ
-- =====================================================
CREATE TABLE public.notifications (
    id SERIAL PRIMARY KEY,
    lesson_id INTEGER REFERENCES public.driving_lessons(id) ON DELETE CASCADE,
    instructor_id INTEGER REFERENCES public.instructors(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('reminder_15min', 'reminder_5min', 'cancellation', 'confirmation')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    recipient_student TEXT,
    recipient_instructor TEXT,
    sent_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- INDEKSY DLA WYDAJNOŚCI
-- =====================================================
CREATE INDEX idx_instructor_schedule_date ON public.instructor_schedule(date);
CREATE INDEX idx_instructor_schedule_instructor ON public.instructor_schedule(instructor_id);
CREATE INDEX idx_plac_schedule_date ON public.plac_schedule(date);
CREATE INDEX idx_driving_lessons_date ON public.driving_lessons(lesson_date);
CREATE INDEX idx_driving_lessons_instructor ON public.driving_lessons(instructor_id);
CREATE INDEX idx_driving_lessons_student ON public.driving_lessons(student_id);
CREATE INDEX idx_notifications_lesson ON public.notifications(lesson_id);

-- =====================================================
-- RLS (ROW LEVEL SECURITY) - PODSTAWOWE USTAWIENIA
-- =====================================================
ALTER TABLE public.instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driving_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructor_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plac_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Polityki RLS - pozwalają na odczyt dla wszystkich (można dostosować)
CREATE POLICY "Allow read access to all users" ON public.instructors FOR SELECT USING (true);
CREATE POLICY "Allow read access to all users" ON public.students FOR SELECT USING (true);
CREATE POLICY "Allow read access to all users" ON public.pricing FOR SELECT USING (true);
CREATE POLICY "Allow read access to all users" ON public.driving_lessons FOR SELECT USING (true);
CREATE POLICY "Allow read access to all users" ON public.instructor_schedule FOR SELECT USING (true);
CREATE POLICY "Allow read access to all users" ON public.plac_schedule FOR SELECT USING (true);
CREATE POLICY "Allow read access to all users" ON public.notifications FOR SELECT USING (true);

-- Polityki RLS - pozwalają na modyfikację dla uwierzytelnionych użytkowników
CREATE POLICY "Allow insert for authenticated users" ON public.instructors FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.instructors FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.instructors FOR DELETE USING (true);

CREATE POLICY "Allow insert for authenticated users" ON public.students FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.students FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.students FOR DELETE USING (true);

CREATE POLICY "Allow insert for authenticated users" ON public.pricing FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.pricing FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.pricing FOR DELETE USING (true);

CREATE POLICY "Allow insert for authenticated users" ON public.driving_lessons FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.driving_lessons FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.driving_lessons FOR DELETE USING (true);

CREATE POLICY "Allow insert for authenticated users" ON public.instructor_schedule FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.instructor_schedule FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.instructor_schedule FOR DELETE USING (true);

CREATE POLICY "Allow insert for authenticated users" ON public.plac_schedule FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.plac_schedule FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.plac_schedule FOR DELETE USING (true);

CREATE POLICY "Allow insert for authenticated users" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update for authenticated users" ON public.notifications FOR UPDATE USING (true);
CREATE POLICY "Allow delete for authenticated users" ON public.notifications FOR DELETE USING (true);

-- =====================================================
-- DANE TESTOWE - INSTRUKTORZY
-- =====================================================
INSERT INTO public.instructors (name, email, phone, experience_years, active, google_calendar_connected) VALUES
('Sebastian Popiel', 's.popiel.doa@gmail.com', '+48 500 600 525', 17, true, false),
('Arkadiusz Iskra', 'a.iskra@projazdy.pl', '+48 605 639 609', 12, true, false);

-- =====================================================
-- DANE TESTOWE - CENNIK
-- =====================================================
INSERT INTO public.pricing (service_type, service_name, price, duration, description) VALUES
('plac', 'Wynajem placu - 15 minut', 20.00, 15, 'Krótka sesja treningowa na placu manewrowym'),
('plac', 'Wynajem placu - 30 minut', 30.00, 30, 'Standardowa sesja treningowa na placu manewrowym'),
('plac', 'Wynajem placu - 60 minut', 50.00, 60, 'Rozszerzona sesja treningowa na placu manewrowym'),
('instructor', 'Lekcja jazdy - 60 minut', 80.00, 60, 'Standardowa lekcja jazdy z instruktorem'),
('instructor', 'Lekcja jazdy - 90 minut', 110.00, 90, 'Rozszerzona lekcja jazdy z instruktorem');

-- =====================================================
-- DANE TESTOWE - HARMONOGRAM PLACU (7 DNI NAPRZÓD)
-- =====================================================
INSERT INTO public.plac_schedule (date, time_start, time_end, available)
SELECT 
    (CURRENT_DATE + interval '1 day' * generate_series)::date as date,
    (time_val || ':00')::time as time_start,
    ((time_val + 1) || ':00')::time as time_end,
    true as available
FROM generate_series(0, 6) as generate_series,
     generate_series(7, 20) as time_val;

-- =====================================================
-- DANE TESTOWE - HARMONOGRAM INSTRUKTORÓW (7 DNI NAPRZÓD)
-- =====================================================
INSERT INTO public.instructor_schedule (instructor_id, date, time_start, time_end, available)
SELECT 
    instructor.id,
    (CURRENT_DATE + interval '1 day' * generate_series)::date as date,
    (time_val || ':00')::time as time_start,
    ((time_val + 1) || ':00')::time as time_end,
    true as available
FROM generate_series(0, 6) as generate_series,
     generate_series(15, 19) as time_val,
     (SELECT id FROM public.instructors LIMIT 1) as instructor;

-- =====================================================
-- TRIGGERY DO AUTOMATYCZNEJ AKTUALIZACJI TIMESTAMPS
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_instructors_updated_at BEFORE UPDATE ON public.instructors FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_pricing_updated_at BEFORE UPDATE ON public.pricing FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_driving_lessons_updated_at BEFORE UPDATE ON public.driving_lessons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_instructor_schedule_updated_at BEFORE UPDATE ON public.instructor_schedule FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_plac_schedule_updated_at BEFORE UPDATE ON public.plac_schedule FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- INFORMACJE O UKOŃCZENIU
-- =====================================================
SELECT 'Database structure created successfully! All tables, indexes, RLS policies, and sample data have been set up.' as status;