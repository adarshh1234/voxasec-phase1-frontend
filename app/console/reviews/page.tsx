"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, GitPullRequest, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getPrReviews } from "@/lib/api/client";

export default function PrReviewsPage() {
  const router = useRouter();
  const [status, setStatus] = React.useState("all");
  const [conclusion, setConclusion] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["pr-reviews", status, conclusion, page],
    queryFn: () => getPrReviews({ status, conclusion, page, limit: 15 }),
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="accent">Automated PR Reviewer</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Pull Request Reviews</h1>
        </div>
        <Link href="/console/integrations">
          <Button size="sm" variant="secondary">
            Manage Repositories
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 md:grid-cols-3">
          <Select
            aria-label="Filter by review status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="running">Running</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
            <option value="skipped">Skipped</option>
          </Select>

          <Select
            aria-label="Filter by check conclusion"
            value={conclusion}
            onChange={(e) => {
              setConclusion(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Conclusions</option>
            <option value="success">Passed</option>
            <option value="failure">Failed</option>
            <option value="neutral">Neutral</option>
          </Select>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : isError ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-[#FF8A80]">
            {error instanceof Error ? error.message : "Unable to load PR reviews."}
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : !data || data.items.length === 0 ? (
        <Card className="p-12 text-center">
          <GitPullRequest className="mx-auto h-9 w-9 text-[#F43F3A]" />
          <p className="mt-3 text-sm font-medium text-white">No Pull Request reviews yet</p>
          <p className="mt-1 text-xs text-[#71717A]">
            Connect a repository under Integrations and open a Pull Request to trigger automated VOXASEC reviews.
          </p>
          <Link href="/console/integrations" className="mt-4 inline-block">
            <Button size="sm">Connect GitHub</Button>
          </Link>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase text-[#71717A]">
                <tr>
                  <th className="px-4 py-3">Repository / PR</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Commit</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Check</th>
                  <th className="px-4 py-3">Findings</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3 text-right">GitHub</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {data.items.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-white/[0.02] cursor-pointer"
                    onClick={() => router.push(`/console/reviews/${r.id}`)}
                  >
                    <td className="px-4 py-3">
                      <p className="font-mono font-medium text-white">
                        {r.repoFullName} #{r.prNumber}
                      </p>
                      <p className="line-clamp-1 text-[11px] text-[#A1A1AA]">{r.prTitle}</p>
                    </td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{r.prAuthor}</td>
                    <td className="px-4 py-3 font-mono text-[#71717A]">
                      {r.headSha.slice(0, 7)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={r.checkConclusion === "failure" ? "accent" : "deterministic"}>
                        {r.checkConclusion}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#A1A1AA]">
                      C:{r.severityCounts.CRITICAL} H:{r.severityCounts.HIGH} M:{r.severityCounts.MEDIUM}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#71717A]">{r.durationMs}ms</td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {r.prUrl && (
                        <a
                          href={r.prUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#FF8A80] hover:underline"
                        >
                          PR <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
