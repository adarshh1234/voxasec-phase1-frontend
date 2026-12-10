import { Info, Package } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PACKAGE_STATUS_META } from "@/lib/utils/constants";
import type { PackageResult } from "@/types";

export function PackageResultsTable({ packages }: { packages: PackageResult[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Package className="h-4 w-4 text-[#F43F3A]" />
          <div>
            <CardTitle>Package &amp; Supply Chain Verification</CardTitle>
            <CardDescription>
              Detects AI-hallucinated package names and typosquatting. Unknown packages are never
              labeled malicious without evidence.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {packages.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-4 text-xs text-[#71717A]">
            <Info className="h-4 w-4" />
            <span>No external package imports detected in the analyzed files.</span>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Ecosystem</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] bg-[#0A0A0A]">
                {packages.map((pkg) => {
                  const meta = PACKAGE_STATUS_META[pkg.status];
                  return (
                    <tr key={`${pkg.ecosystem}-${pkg.name}`} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono font-medium text-white">{pkg.name}</td>
                      <td className="px-4 py-3 font-mono text-[#A1A1AA]">{pkg.ecosystem}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#A1A1AA]">{pkg.evidence}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
