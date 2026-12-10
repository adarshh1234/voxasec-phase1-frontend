"use client";

import * as React from "react";
import { ShieldAlert, ShieldOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPolicies } from "@/lib/api/client";

export default function PoliciesPage() {
  const [data, setData] = React.useState<Awaited<ReturnType<typeof getPolicies>> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void getPolicies()
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load policies"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Badge variant="accent">Enforcement Policies</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          PR Thresholds &amp; Learned Suppressions
        </h1>
      </div>

      {error && (
        <div className="rounded-xl border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-4 py-3 text-xs text-[#FF8A80]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-[#F43F3A]" />
            Repository Thresholds ({data?.repositories.length ?? 0})
          </CardTitle>
          <CardDescription>
            Org defaults: AI consent {data?.orgDefaults.requireAiConsent ? "Required" : "Optional"} &bull; Secret redaction{" "}
            {data?.orgDefaults.redactSecrets ? "Enabled" : "Disabled"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data || data.repositories.length === 0 ? (
            <p className="text-xs text-[#71717A]">
              No repositories configured yet. Connect GitHub under Integrations to manage per-repo thresholds.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase text-[#71717A]">
                  <tr>
                    <th className="px-4 py-3">Repository</th>
                    <th className="px-4 py-3">Fail Threshold</th>
                    <th className="px-4 py-3">AI Advisory</th>
                    <th className="px-4 py-3">Max Inline</th>
                    <th className="px-4 py-3">Ignored Rules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] bg-[#0A0A0A]">
                  {data.repositories.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono font-medium text-white">{r.fullName}</td>
                      <td className="px-4 py-3">
                        <Badge variant="accent">{r.config.failOn}</Badge>
                      </td>
                      <td className="px-4 py-3 text-[#A1A1AA]">
                        {r.config.aiEnabled ? "Enabled" : "Disabled"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#A1A1AA]">
                        {r.config.maxInlineComments}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#71717A]">
                        {r.config.ignoredRules.length > 0 ? r.config.ignoredRules.join(", ") : "None"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldOff className="h-4 w-4 text-[#FB923C]" />
            Learned Suppressions ({data?.suppressions.length ?? 0})
          </CardTitle>
          <CardDescription>
            Findings suppressed via `@voxasec ignore` or dismissed PR comments. Identical fingerprints are skipped in future reviews.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data || data.suppressions.length === 0 ? (
            <p className="text-xs text-[#71717A]">No learned suppressions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase text-[#71717A]">
                  <tr>
                    <th className="px-4 py-3">Repository</th>
                    <th className="px-4 py-3">Rule / Fingerprint</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] bg-[#0A0A0A]">
                  {data.suppressions.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-mono text-white">{s.repoFullName}</td>
                      <td className="px-4 py-3 font-mono text-[#A1A1AA]">{s.ruleId}</td>
                      <td className="px-4 py-3 text-[#A1A1AA]">{s.reason}</td>
                      <td className="px-4 py-3 font-mono text-[#71717A]">{s.suppressedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
