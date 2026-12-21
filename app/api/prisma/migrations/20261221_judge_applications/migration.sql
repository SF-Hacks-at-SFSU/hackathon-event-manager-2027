CREATE TABLE IF NOT EXISTS public.judge_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  status public.application_status NOT NULL DEFAULT 'pending',
  full_name text NOT NULL,
  phone_number text NOT NULL,
  email text NOT NULL,
  organization text NOT NULL,
  job_title text NOT NULL,
  linkedin_url text NOT NULL,
  portfolio_url text,
  resume_path text NOT NULL,
  headshot_path text NOT NULL,
  gender text NOT NULL,
  race_ethnicity text NOT NULL,
  prior_experience text NOT NULL,
  evaluation_approach text NOT NULL,
  expertise_areas text[] NOT NULL DEFAULT '{}',
  why_good_fit text NOT NULL,
  what_you_enjoy text NOT NULL,
  availability text NOT NULL,
  partial_availability text,
  closing_ceremony text NOT NULL,
  signature text NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT judge_applications_event_user_key UNIQUE (event_id, user_id)
);

-- Only the API (service connection) reads this table; block anon PostgREST access.
ALTER TABLE public.judge_applications ENABLE ROW LEVEL SECURITY;
