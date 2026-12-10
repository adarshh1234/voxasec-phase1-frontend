"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { ScanResultsView } from "@/components/analyzer/ScanResultsView";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getScanById } from "@/lib/api/client";

export default function ScanDetailPage() {
  const params = useParams<{ id: string }>();
  const scanId = params.id;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["scan", scanId],
    queryFn: () => getScanById(scanId),
    enabled: Boolean(scanId),
  });

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <Link
          href="/console/scans"
          className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Scan History
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-[520px] rounded-2xl" />
        </div>
      ) : isError || !data ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-[#FF8A80]">
            {error instanceof Error ? error.message : "Scan not found."}
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </Card>
      ) : (
        <ScanResultsView initialScan={data} />
      )}
    </div>
  );
}
