"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ScanResultsView } from "@/components/analyzer/ScanResultsView";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPrReviewById, getScanById } from "@/lib/api/client";

export default function PrReviewDetailPage() {
  const params = useParams<{ id: string }>();
  const reviewId = params.id;

  const reviewQuery = useQuery({
    queryKey: ["pr-review", reviewId],
    queryFn: () => getPrReviewById(reviewId),
    enabled: Boolean(reviewId),
  });

  const scanId = reviewQuery.data?.scanId ?? "";
  const scanQuery = useQuery({
    queryKey: ["scan", scanId],
    queryFn: () => getScanById(scanId),
    enabled: Boolean(scanId),
  });

  if (reviewQuery.isLoading) {
    return <Skeleton className="h-80 rounded-2xl" />;
  }

  if (reviewQuery.isError || !reviewQuery.data) {
    return (
      <Card className="p-8 text-center text-sm text-[#FF8A80]">
        {reviewQuery.error instanceof Error ? reviewQuery.error.message : "PR review not found."}
      </Card>
    );
  }

  const r = reviewQuery.data;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/console/reviews"
          className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to PR Reviews
        </Link>
        {r.prUrl && (
          <a
            href={r.prUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#FF8A80] hover:underline"
          >
            Open PR #{r.prNumber} on GitHub <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={r.checkConclusion === "failure" ? "accent" : "deterministic"}>
                Check: {r.checkConclusion}
              </Badge>
              <Badge>{r.status}</Badge>
              <span className="font-mono text-xs text-[#71717A]">
                {r.repoFullName}#{r.prNumber} &bull; {r.headSha.slice(0, 7)}
              </span>
            </div>
            <h1 className="mt-2 text-lg font-semibold text-white">{r.prTitle}</h1>
          </div>
          <div className="text-right font-mono text-xs text-[#A1A1AA]">
            <p>Inline Comments Posted: {r.postedCommentsCount}</p>
            <p>Suppressed / Overflow: {r.suppressedOverflowCount}</p>
          </div>
        </CardContent>
      </Card>

      {scanQuery.isLoading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : scanQuery.data ? (
        <ScanResultsView initialScan={scanQuery.data} />
      ) : (
        <Card className="p-6 text-xs text-[#71717A]">
          No scan findings recorded for this PR review ({r.errorMessage ?? r.status}).
        </Card>
      )}
    </div>
  );
}
