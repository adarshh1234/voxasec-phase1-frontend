"use client";

import * as React from "react";
import { AnalyzerInputPanel } from "@/components/analyzer/AnalyzerInputPanel";
import { ScanResultsView } from "@/components/analyzer/ScanResultsView";
import { Badge } from "@/components/ui/badge";
import { cancelScan, postScan } from "@/lib/api/client";
import type { CreateScanRequest, Scan, ScanStatus } from "@/types";

export default function AnalyzerPage() {
  const [scanStatus, setScanStatus] = React.useState<ScanStatus | "idle">("idle");
  const [activeScanId, setActiveScanId] = React.useState<string | null>(null);
  const [resultScan, setResultScan] = React.useState<Scan | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const cancelledRef = React.useRef(false);

  const handleAnalyze = async (request: CreateScanRequest) => {
    cancelledRef.current = false;
    setErrorMessage(null);
    setResultScan(null);
    setActiveScanId(null);
    setScanStatus("queued");

    try {
      const completed = await postScan(
        request,
        (status) => {
          if (!cancelledRef.current) {
            setScanStatus(status);
          }
        },
        (id) => setActiveScanId(id)
      );
      if (cancelledRef.current || completed.status === "cancelled") return;

      setScanStatus("completed");
      setResultScan(completed);
      setToastMessage(`Scan completed: ${completed.score}/100 (Grade ${completed.grade})`);
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      if (cancelledRef.current) return;
      setScanStatus("failed");
      setErrorMessage(
        err instanceof Error ? err.message : "Scan failed. Please try again."
      );
    }
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    setScanStatus("cancelled");
    if (activeScanId) {
      void cancelScan(activeScanId).catch(() => undefined);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Badge variant="accent">Deep Inspection</Badge>
            <span className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
              AI Code Analyzer
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Inspect AI-Generated Code
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Submit snippets, multi-file uploads, or PRs to surface vulnerabilities, secrets,
            hallucinated packages, and logic bugs.
          </p>
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-500/40 bg-[#141414] px-4 py-2.5 text-xs font-medium text-emerald-300 shadow-2xl"
        >
          {toastMessage}
        </div>
      )}

      {resultScan ? (
        <ScanResultsView
          initialScan={resultScan}
          onBackToInput={() => {
            setResultScan(null);
            setActiveScanId(null);
            setScanStatus("idle");
          }}
        />
      ) : (
        <AnalyzerInputPanel
          onAnalyze={(req) => void handleAnalyze(req)}
          scanStatus={scanStatus}
          onCancel={handleCancel}
          errorMessage={errorMessage}
        />
      )}
    </div>
  );
}
