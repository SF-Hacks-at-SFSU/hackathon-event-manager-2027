"use client";

import { trpc } from "@/utils/trpc";
import Link from "next/link";
import { useMemo, useState } from "react";

const STATUSES = ["pending", "accepted", "rejected", "waitlisted"] as const;
type Status = (typeof STATUSES)[number];

const SECTIONS: Array<{ status: Status; title: string; description: string }> =
  [
    {
      status: "pending",
      title: "Pending review",
      description: "Judge applications that still need a decision.",
    },
    {
      status: "accepted",
      title: "Approved",
      description: "Judges confirmed for this event.",
    },
    {
      status: "waitlisted",
      title: "Waitlisted",
      description: "Judges we may reach out to later.",
    },
    {
      status: "rejected",
      title: "Not approved",
      description: "Judge applications that were not accepted.",
    },
  ];

export default function JudgeApplicationsPage() {
  const utils = trpc.useUtils();
  const [query, setQuery] = useState("");
  const list = trpc.judgeApplications.listByEvent.useQuery();
  const updateStatus = trpc.judgeApplications.updateStatus.useMutation({
    onSuccess: () => void utils.judgeApplications.listByEvent.invalidate(),
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = list.data ?? [];
    if (!q) return rows;
    return rows.filter((a) =>
      [a.fullName, a.email, a.organization, a.jobTitle, a.phoneNumber]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [list.data, query]);

  if (list.isLoading)
    return <div className="admin-card h-52 animate-pulse bg-white/50" />;
  if (list.isError)
    return <p className="text-sm text-red-600">{list.error.message}</p>;

  const rows = list.data ?? [];

  return (
    <div>
      <div className="mb-8">
        <p className="admin-kicker">Judge management</p>
        <h1 className="admin-title">Judge Applications</h1>
        <p className="admin-subtitle">
          Review people who applied to judge. Kept separate from participant
          applications.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Total", rows.length],
          ["Pending", rows.filter((a) => a.status === "pending").length],
          ["Approved", rows.filter((a) => a.status === "accepted").length],
          [
            "Fully available",
            rows.filter((a) => a.availability.startsWith("Yes")).length,
          ],
        ].map(([label, value]) => (
          <div key={label} className="admin-card px-5 py-4">
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-gray-950">
              {value}
            </p>
          </div>
        ))}
      </div>

      {updateStatus.isError && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {updateStatus.error.message}
        </div>
      )}

      <div className="admin-card mb-6 p-4 sm:p-5">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, company, or title"
          className="w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2.5 text-sm text-gray-950 outline-none placeholder:text-gray-400 focus:border-[#d41486] focus:ring-2 focus:ring-[#d41486]/10 sm:max-w-xl"
        />
      </div>

      <div className="space-y-6">
        {SECTIONS.map((section) => {
          const items = filtered.filter((a) => a.status === section.status);
          return (
            <section
              key={section.status}
              className="admin-card overflow-hidden"
            >
              <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] px-5 py-5 sm:px-6">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-gray-950">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-[13px] text-gray-500">
                    {section.description}
                  </p>
                </div>
                <span className="grid min-w-7 place-items-center rounded-full bg-black/[0.055] px-2.5 py-1 text-xs font-semibold text-gray-600">
                  {items.length}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-500">
                  No judge applications in this section.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-black/[0.055] bg-black/[0.018] text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500">
                        <th className="px-5 py-3 sm:px-6">Name</th>
                        <th className="px-5 py-3 sm:px-6">Company / Role</th>
                        <th className="px-5 py-3 sm:px-6">Availability</th>
                        <th className="px-5 py-3 sm:px-6">Change decision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((a) => (
                        <tr
                          key={a.id}
                          className="border-b border-black/[0.055] last:border-b-0 hover:bg-black/[0.018]"
                        >
                          <td className="px-5 py-4 sm:px-6">
                            <Link
                              href={`/dashboard/judge-applications/${a.id}`}
                              className="group block max-w-72"
                            >
                              <span className="block truncate font-medium text-gray-950 group-hover:text-[#b20f70]">
                                {a.fullName}
                              </span>
                              <span className="mt-1 block truncate text-xs text-gray-500">
                                {a.email}
                              </span>
                            </Link>
                          </td>
                          <td className="max-w-xs truncate px-5 py-4 text-gray-500 sm:px-6">
                            {a.jobTitle} · {a.organization}
                          </td>
                          <td className="max-w-xs truncate px-5 py-4 text-gray-500 sm:px-6">
                            {a.availability}
                          </td>
                          <td className="px-5 py-4 sm:px-6">
                            <div className="flex flex-wrap gap-1.5">
                              {STATUSES.map((status) => {
                                const current = a.status === status;
                                return (
                                  <button
                                    key={status}
                                    type="button"
                                    disabled={updateStatus.isPending || current}
                                    onClick={() =>
                                      updateStatus.mutate({
                                        judgeApplicationId: a.id,
                                        status,
                                      })
                                    }
                                    className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition disabled:cursor-default ${
                                      current
                                        ? "border-gray-950 bg-gray-950 text-white shadow-sm"
                                        : "border-black/[0.1] bg-white/60 text-gray-600 hover:border-black/20 hover:bg-white disabled:opacity-50"
                                    }`}
                                  >
                                    {status}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
