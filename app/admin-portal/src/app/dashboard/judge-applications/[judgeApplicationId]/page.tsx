"use client";

import { trpc } from "@/utils/trpc";
import Link from "next/link";
import { useParams } from "next/navigation";

function Detail({
  label,
  value,
  wide,
}: {
  label: string;
  value: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
        {label}
      </dt>
      <dd className="mt-1.5 whitespace-pre-wrap break-words text-sm text-gray-900">
        {value || "—"}
      </dd>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="admin-card p-5 sm:p-6">
      <h2 className="mb-5 text-[15px] font-semibold tracking-[-0.02em] text-gray-950">
        {title}
      </h2>
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function ExternalLink({ href }: { href: string | null }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-[#b20f70] underline-offset-2 hover:underline"
    >
      {href}
    </a>
  );
}

function FileButton({
  id,
  kind,
  label,
}: {
  id: string;
  kind: "resume" | "headshot";
  label: string;
}) {
  const utils = trpc.useUtils();
  return (
    <button
      type="button"
      className="admin-button-secondary"
      onClick={async () => {
        const tab = window.open("", "_blank");
        try {
          const { url } = await utils.judgeApplications.fileUrl.fetch({
            judgeApplicationId: id,
            kind,
          });
          if (tab) tab.location.href = url;
        } catch {
          tab?.close();
          alert("Could not open the file.");
        }
      }}
    >
      {label}
    </button>
  );
}

export default function JudgeApplicationDetailPage() {
  const params = useParams<{ judgeApplicationId: string }>();
  const list = trpc.judgeApplications.listByEvent.useQuery();
  const a = list.data?.find((row) => row.id === params.judgeApplicationId);

  if (list.isLoading)
    return <div className="admin-card h-72 animate-pulse bg-white/50" />;

  if (list.isError || !a) {
    return (
      <div className="admin-card p-6">
        <p className="text-sm font-medium text-red-700">
          {list.error?.message ?? "Judge application is unavailable."}
        </p>
        <Link
          href="/dashboard/judge-applications"
          className="mt-4 inline-flex text-sm font-semibold text-gray-700 hover:text-gray-950"
        >
          ← Back to judge applications
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/dashboard/judge-applications"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-gray-950"
      >
        <span aria-hidden="true">←</span>
        Back to judge applications
      </Link>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="admin-kicker">Judge application</p>
          <h1 className="admin-title">{a.fullName}</h1>
          <p className="admin-subtitle">
            {a.jobTitle} · {a.organization}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FileButton id={a.id} kind="resume" label="Open resume" />
          <FileButton id={a.id} kind="headshot" label="Open headshot" />
          <span className="rounded-full bg-gray-950 px-3.5 py-2 text-xs font-semibold capitalize text-white shadow-sm">
            {a.status}
          </span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Personal info">
          <Detail label="Email" value={a.email} />
          <Detail label="Phone number" value={a.phoneNumber} />
          <Detail label="Company / Organization" value={a.organization} />
          <Detail label="Job title / Role" value={a.jobTitle} />
          <Detail
            label="LinkedIn"
            value={<ExternalLink href={a.linkedinUrl} />}
          />
          <Detail
            label="GitHub / Portfolio"
            value={<ExternalLink href={a.portfolioUrl} />}
          />
          <Detail
            label="Applied"
            value={new Date(a.createdAt).toLocaleString()}
          />
        </Section>

        <Section title="Availability & participation">
          <Detail label="Judging 11:30 AM – 3:30 PM" value={a.availability} />
          <Detail label="Partial window" value={a.partialAvailability} />
          <Detail label="Closing ceremony at 4 PM" value={a.closingCeremony} />
          <Detail label="Signature" value={a.signature} />
        </Section>

        <div className="xl:col-span-2">
          <Section title="Expertise & experience">
            <Detail
              wide
              label="Confident evaluating"
              value={a.expertiseAreas.join(", ")}
            />
            <Detail
              wide
              label="Previous judging / mentoring experience"
              value={a.priorExperience}
            />
            <Detail
              wide
              label="How they evaluate innovation and impact"
              value={a.evaluationApproach}
            />
            <Detail
              wide
              label="Why they'd be a strong judge"
              value={a.whyGoodFit}
            />
            <Detail
              wide
              label="What they enjoy about judging / mentoring"
              value={a.whatYouEnjoy}
            />
          </Section>
        </div>

        <Section title="Demographics (aggregate reporting only)">
          <Detail label="Gender" value={a.gender} />
          <Detail label="Race / Ethnicity" value={a.raceEthnicity} />
        </Section>
      </div>
    </div>
  );
}
