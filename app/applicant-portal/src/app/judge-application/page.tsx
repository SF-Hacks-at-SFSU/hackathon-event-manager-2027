'use client';

import RequiredStar from '@/components/form/RequiredStar';
import { Button } from '@/components/shadcn/ui/button';
import { Input } from '@/components/shadcn/ui/input';
import { Progress } from '@/components/shadcn/ui/progress';
import EventHeader from '@/components/ui/event-header';
import { Spinner } from '@/components/ui/shadcn-io/spinner';
import { useUser } from '@/hooks/auth';
import { trpc } from '@/utils/trpc';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const EXPERTISE = [
  'Web Development',
  'Mobile Apps',
  'AI / Machine Learning',
  'Game Development',
  'Cybersecurity',
  'Design / UI/UX',
  'Hardware / IoT',
  'Open Innovation / Other'
] as const;
const GENDERS = ['Female', 'Male', 'Non-Binary', 'Prefer not to say'];
const RACES = [
  'American Indian or Alaska Native',
  'Asian',
  'Black or African American',
  'Hispanic or Latino',
  'Middle Eastern or North African',
  'Native Hawaiian or Pacific Islander',
  'White',
  'Prefer not to say'
];
const AVAILABILITY = [
  "Yes, I'm fully available",
  'Partially available (please specify below)',
  "No, I'm unavailable"
];
const CLOSING = [
  'Yes, I’d love to stay',
  'Maybe, depends on my schedule',
  'No, I’ll have to leave after the judging period'
];
const MAX_FILE_BYTES = 4 * 1024 * 1024;

type Values = {
  fullName: string;
  phoneNumber: string;
  email: string;
  organization: string;
  jobTitle: string;
  linkedinUrl: string;
  portfolioUrl: string;
  resumePath: string;
  headshotPath: string;
  gender: string;
  raceEthnicity: string;
  priorExperience: string;
  evaluationApproach: string;
  expertiseAreas: (typeof EXPERTISE)[number][];
  whyGoodFit: string;
  whatYouEnjoy: string;
  availability: string;
  partialAvailability: string;
  closingCeremony: string;
  signature: string;
};

const EMPTY: Values = {
  fullName: '',
  phoneNumber: '',
  email: '',
  organization: '',
  jobTitle: '',
  linkedinUrl: '',
  portfolioUrl: '',
  resumePath: '',
  headshotPath: '',
  gender: '',
  raceEthnicity: '',
  priorExperience: '',
  evaluationApproach: '',
  expertiseAreas: [],
  whyGoodFit: '',
  whatYouEnjoy: '',
  availability: '',
  partialAvailability: '',
  closingCeremony: '',
  signature: ''
};

const STEPS = [
  { key: 'personal', label: 'Personal Info' },
  { key: 'expertise', label: 'Expertise & Experience' },
  { key: 'availability', label: 'Availability & Participation' }
] as const;

const isUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

function validate(step: number, v: Values): Partial<Record<keyof Values, string>> {
  const e: Partial<Record<keyof Values, string>> = {};
  const req = (k: keyof Values, msg = 'This field is required.') => {
    const val = v[k];
    if (Array.isArray(val) ? val.length === 0 : !String(val).trim()) e[k] = msg;
  };
  if (step === 0) {
    (['fullName', 'phoneNumber', 'organization', 'jobTitle'] as const).forEach((k) => req(k));
    if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Enter a valid email.';
    if (!isUrl(v.linkedinUrl)) e.linkedinUrl = 'Enter the full URL, starting with https://';
    if (v.portfolioUrl && !isUrl(v.portfolioUrl))
      e.portfolioUrl = 'Enter the full URL, starting with https://';
    req('resumePath', 'Please upload your resume.');
    req('headshotPath', 'Please upload a headshot.');
    req('gender', 'Select an option.');
    req('raceEthnicity', 'Select an option.');
  }
  if (step === 1) {
    (['priorExperience', 'evaluationApproach', 'whyGoodFit', 'whatYouEnjoy'] as const).forEach(
      (k) => req(k)
    );
    req('expertiseAreas', 'Select at least one area.');
  }
  if (step === 2) {
    req('availability', 'Select an option.');
    req('closingCeremony', 'Select an option.');
    req('signature', 'Type your full name to sign.');
  }
  return e;
}

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <p className="text-sm font-medium leading-snug">
      {children}
      {required && <RequiredStar />}
    </p>
  );
}

function ErrorText({ msg }: { msg?: string }) {
  return msg ? <p className="text-sm text-destructive">{msg}</p> : null;
}

function readBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function JudgeApplicationPage() {
  const { user } = useUser();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [fileNames, setFileNames] = useState({ resume: '', headshot: '' });
  const [uploading, setUploading] = useState<'resume' | 'headshot' | null>(null);

  const existing = trpc.judgeApplications.me.useQuery(undefined, {
    enabled: Boolean(user),
    retry: 1,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000
  });
  const draftKey = user ? `judge-application-draft:${user.id}` : null;
  const [draftLoaded, setDraftLoaded] = useState(false);

  // Keep answers if the applicant leaves the page and comes back.
  useEffect(() => {
    if (!draftKey || draftLoaded) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const draft = JSON.parse(saved) as {
          values?: Partial<Values>;
          step?: number;
          fileNames?: typeof fileNames;
        };
        if (draft.values) setValues((v) => ({ ...v, ...draft.values }));
        if (typeof draft.step === 'number')
          setStep(Math.min(Math.max(draft.step, 0), STEPS.length - 1));
        if (draft.fileNames) setFileNames(draft.fileNames);
      }
    } catch {}
    setDraftLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey || !draftLoaded) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ values, step, fileNames }));
    } catch {}
  }, [draftKey, draftLoaded, values, step, fileNames]);
  const upload = trpc.judgeApplications.uploadFile.useMutation();
  const submit = trpc.judgeApplications.submit.useMutation({
    onSuccess: () => {
      if (draftKey) localStorage.removeItem(draftKey);
      toast.success('Thanks! Your judge application was submitted.');
      void existing.refetch();
    },
    onError: (err) => toast.error(err.message || 'There was an error submitting your application.')
  });

  useEffect(() => {
    if (user?.email) setValues((v) => (v.email ? v : { ...v, email: user.email ?? '' }));
  }, [user?.email]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function handleFile(kind: 'resume' | 'headshot', file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error('Files must be under 4 MB.');
      return;
    }
    setUploading(kind);
    try {
      const { path } = await upload.mutateAsync({
        kind,
        fileName: file.name,
        contentType: file.type,
        base64: await readBase64(file)
      });
      set(kind === 'resume' ? 'resumePath' : 'headshotPath', path);
      setFileNames((f) => ({ ...f, [kind]: file.name }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
    }
  }

  function next() {
    const e = validate(step, values);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    submit.mutate({
      ...values,
      portfolioUrl: values.portfolioUrl || undefined,
      partialAvailability: values.partialAvailability || undefined
    });
  }

  if (existing.isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }

  if (existing.isError) {
    return (
      <main className="mx-auto w-full max-w-3xl">
        <div className="portal-surface space-y-4 px-6 py-10 sm:px-10">
          <EventHeader label="Judge application" />
          <p className="portal-copy">
            We couldn&apos;t load the judge application right now. Please refresh the page in a
            moment.
          </p>
          <Button variant="outline" onClick={() => void existing.refetch()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }

  if (existing.data) {
    return (
      <main className="mx-auto w-full max-w-3xl">
        <div className="portal-surface space-y-5 px-6 py-10 sm:px-10">
          <EventHeader label="Judge application" />
          <h2 className="text-2xl font-semibold tracking-tight">Application received</h2>
          <p className="portal-copy">
            Thanks for applying to judge, {existing.data.fullName}. Our team will review your
            application and reach out at {existing.data.email}.
          </p>
          <p className="text-sm text-muted-foreground">
            Status:{' '}
            <span className="font-medium capitalize text-foreground">{existing.data.status}</span>
          </p>
        </div>
      </main>
    );
  }

  const text = (
    key: keyof Values,
    label: string,
    opts: { required?: boolean; placeholder?: string; type?: string } = {}
  ) => (
    <div className="space-y-2">
      <Label required={opts.required}>{label}</Label>
      <Input
        type={opts.type ?? 'text'}
        placeholder={opts.placeholder}
        value={values[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
      />
      <ErrorText msg={errors[key]} />
    </div>
  );

  const area = (key: keyof Values, label: string) => (
    <div className="space-y-2">
      <Label required>{label}</Label>
      <textarea
        rows={5}
        value={values[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
        className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <ErrorText msg={errors[key]} />
    </div>
  );

  const radio = (key: keyof Values, label: string, options: string[]) => (
    <div className="space-y-3">
      <Label required>{label}</Label>
      <div className="flex flex-col gap-3 pl-1">
        {options.map((opt) => (
          <label key={opt} className="flex cursor-pointer items-center gap-3">
            <input
              type="radio"
              name={key}
              checked={values[key] === opt}
              onChange={() => set(key, opt as never)}
              className="size-5 cursor-pointer accent-primary"
            />
            <span className="text-sm">{opt}</span>
          </label>
        ))}
      </div>
      <ErrorText msg={errors[key]} />
    </div>
  );

  const file = (
    kind: 'resume' | 'headshot',
    label: React.ReactNode,
    accept: string,
    hint: string
  ) => (
    <div className="space-y-2">
      <Label required>{label}</Label>
      <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-input px-4 py-6 text-center text-sm text-muted-foreground transition hover:border-primary">
        <input
          type="file"
          accept={accept}
          className="sr-only"
          disabled={uploading !== null}
          onChange={(e) => void handleFile(kind, e.target.files?.[0])}
        />
        {uploading === kind ? (
          <Spinner />
        ) : fileNames[kind] ? (
          <span className="font-medium text-foreground">
            ✓ {fileNames[kind]} (click to replace)
          </span>
        ) : (
          <span className="font-medium">Click to choose a file</span>
        )}
        <span className="text-xs">{hint}</span>
      </label>
      <ErrorText msg={errors[kind === 'resume' ? 'resumePath' : 'headshotPath']} />
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-3xl">
      <div className="portal-surface overflow-hidden">
        <div className="border-b border-white/8 px-6 py-7 sm:px-10 sm:py-9">
          <div className="space-y-5">
            <EventHeader label="Judge application" />
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>
                  Step {step + 1} of {STEPS.length}
                </span>
                <span>{Math.round(((step + 1) / STEPS.length) * 100)}% complete</span>
              </div>
              <Progress value={((step + 1) / STEPS.length) * 100} className="h-1.5" />
              <div className="hidden grid-cols-3 gap-2 sm:grid">
                {STEPS.map((item, index) => (
                  <div
                    key={item.key}
                    className={
                      index === step
                        ? 'rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary'
                        : index < step
                          ? 'px-3 py-2 text-xs font-medium text-foreground'
                          : 'px-3 py-2 text-xs text-muted-foreground'
                    }
                  >
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-8 sm:px-10 sm:py-10">
          <div className="mb-8 space-y-2">
            <p className="portal-eyebrow">{STEPS[step].key}</p>
            <h2 className="text-2xl font-semibold tracking-tight">{STEPS[step].label}</h2>
            {step === 1 && (
              <p className="portal-copy max-w-2xl">
                We value authenticity. Please make sure your responses reflect your own experiences
                and insights rather than AI-generated content.
              </p>
            )}
          </div>

          <div className="space-y-7">
            {step === 0 && (
              <>
                {text('fullName', 'Full Name', { required: true })}
                {text('phoneNumber', 'Phone Number', {
                  required: true,
                  type: 'tel',
                  placeholder: '+1 415 555 0123'
                })}
                {text('email', 'Email', { required: true, type: 'email' })}
                {text('organization', 'Company/Organization', { required: true })}
                {text('jobTitle', 'Job Title/Role', { required: true })}
                {text('linkedinUrl', 'LinkedIn URL', {
                  required: true,
                  placeholder: 'https://linkedin.com/in/yourprofile'
                })}
                {text('portfolioUrl', 'GitHub / Portfolio URL', { placeholder: 'https://' })}
                {file('resume', 'Resume', 'application/pdf', 'PDF, up to 4 MB')}
                {file(
                  'headshot',
                  <>
                    Professional Headshot
                    <span className="mt-1 block font-normal text-muted-foreground">
                      Please upload a clear, professional photo (headshot-style) that we can use for
                      SF Hacks 2027 materials, such as our website and judge introductions.
                    </span>
                  </>,
                  'image/jpeg,image/png,image/webp',
                  'JPG, PNG or WebP, up to 4 MB'
                )}
                <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Demographic Information:</span> SF
                  Hacks values diversity and inclusion. We collect demographic information to better
                  understand and improve representation among our judges. Your responses are
                  confidential, used only for aggregate reporting, and will not influence selection
                  decisions.
                </div>
                {radio('gender', 'Gender', GENDERS)}
                {radio('raceEthnicity', 'Race / Ethnicity', RACES)}
              </>
            )}

            {step === 1 && (
              <>
                {area(
                  'priorExperience',
                  'Do you have previous experience judging or mentoring at hackathons? If yes, please describe. (If not, please enter "N/A".)'
                )}
                {area(
                  'evaluationApproach',
                  'How do you usually evaluate innovation and impact in a project?'
                )}
                <div className="space-y-3">
                  <Label required>
                    What type of projects or technologies are you most confident evaluating?
                  </Label>
                  <div className="flex flex-col gap-3 pl-1">
                    {EXPERTISE.map((opt) => (
                      <label key={opt} className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={values.expertiseAreas.includes(opt)}
                          onChange={(e) =>
                            set(
                              'expertiseAreas',
                              e.target.checked
                                ? [...values.expertiseAreas, opt]
                                : values.expertiseAreas.filter((x) => x !== opt)
                            )
                          }
                          className="size-5 cursor-pointer rounded border-input accent-primary"
                        />
                        <span className="text-sm">{opt}</span>
                      </label>
                    ))}
                  </div>
                  <ErrorText msg={errors.expertiseAreas} />
                </div>
                {area(
                  'whyGoodFit',
                  'Why do you believe you would be a strong fit to serve as a judge for SF Hacks 2027?'
                )}
                {area(
                  'whatYouEnjoy',
                  'What do you enjoy most about participating in hackathons as a judge or mentor?'
                )}
              </>
            )}

            {step === 2 && (
              <>
                {radio(
                  'availability',
                  'The judging period for SF Hacks 2027 will take place from 11:30 AM – 3:30 PM on 02/21/2027. Are you available during this time?',
                  AVAILABILITY
                )}
                {text(
                  'partialAvailability',
                  'If you’re only partially available, please specify your preferred judging time window.'
                )}
                {radio(
                  'closingCeremony',
                  'Are you open to staying for the closing ceremony at 4 PM?',
                  CLOSING
                )}
                <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Confirmation &amp; Signature:</span>{' '}
                  I confirm that the information I have provided is accurate to the best of my
                  knowledge. I understand that by submitting this form, I am expressing interest in
                  serving as a judge for SF Hacks 2027, and that my availability during the event
                  window (11:30 AM – 3:30 PM) is required if selected.
                </div>
                {text('signature', 'Type your full name as your signature', { required: true })}
              </>
            )}
          </div>

          <div className="mt-10 flex items-center justify-between gap-3 border-t border-white/8 pt-6">
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : (
              <div />
            )}
            <Button
              onClick={next}
              disabled={submit.isPending || uploading !== null}
              className="min-w-32"
            >
              {submit.isPending ? (
                <Spinner />
              ) : step === STEPS.length - 1 ? (
                'Submit Application'
              ) : (
                'Continue'
              )}
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
