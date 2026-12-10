"use client";

import * as React from "react";
import {
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  ShieldOff,
  Wand2,
  X,
} from "lucide-react";
import { DiffViewer } from "@/components/analyzer/DiffViewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORY_LABELS,
  CONFIDENCE_LABELS,
  SEVERITY_META,
} from "@/lib/utils/constants";
import type { Finding, FindingStatus } from "@/types";

export interface FindingDrawerProps {
  finding: Finding | null;
  language: string;
  onClose: () => void;
  onApplyFix?: (finding: Finding) => Promise<{ verified: boolean } | void>;
  onUpdateStatus: (
    findingId: string,
    status: FindingStatus,
    reason?: string
  ) => Promise<void>;
}

export function FindingDrawer({
  finding,
  language,
  onClose,
  onApplyFix,
  onUpdateStatus,
}: FindingDrawerProps) {
  const [copied, setCopied] = React.useState(false);
  const [verifyingFix, setVerifyingFix] = React.useState(false);
  const [verifyMessage, setVerifyMessage] = React.useState<{
    verified: boolean;
    text: string;
  } | null>(null);
  const [suppressionMode, setSuppressionMode] = React.useState<
    "false_positive" | "accepted_risk" | null
  >(null);
  const [reason, setReason] = React.useState("");
  const [reasonError, setReasonError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setSuppressionMode(null);
    setReason("");
    setReasonError(null);
    setVerifyMessage(null);
  }, [finding?.id]);

  React.useEffect(() => {
    if (!finding) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finding, onClose]);

  if (!finding) return null;

  const sev = SEVERITY_META[finding.severity];

  const handleCopyFix = async () => {
    if (!finding.suggestedFix) return;
    await navigator.clipboard.writeText(finding.suggestedFix.after);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSuppressSubmit = async () => {
    if (!suppressionMode) return;
    if (reason.trim().length < 3) {
      setReasonError("A reason (minimum 3 characters) is required for audit logging.");
      return;
    }
    setSaving(true);
    setReasonError(null);
    try {
      await onUpdateStatus(finding.id, suppressionMode, reason.trim());
      setSuppressionMode(null);
      setReason("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Finding details: ${finding.title}`}
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-white/[0.1] bg-[#111111] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] p-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${sev.bgClass} ${sev.textClass} ${sev.borderClass}`}
              >
                {finding.severity}
              </span>
              <Badge variant={finding.detector === "deterministic" ? "deterministic" : "ai"}>
                {finding.detector === "deterministic" ? "DETERMINISTIC" : "AI-ASSISTED"}
              </Badge>
              <Badge>{CONFIDENCE_LABELS[finding.confidence]}</Badge>
              <Badge variant="outline">{finding.ruleId}</Badge>
            </div>
            <h2 className="text-lg font-semibold text-white">{finding.title}</h2>
            <p className="font-mono text-xs text-[#A1A1AA]">
              {finding.file}:{finding.line}:{finding.column} &bull;{" "}
              {CATEGORY_LABELS[finding.category]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close finding drawer"
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          {finding.detector === "ai" && (
            <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-3 text-xs text-violet-200">
              AI-assisted advisory finding. Treat as a hypothesis and verify before applying.
            </div>
          )}

          {(finding.status === "false_positive" || finding.status === "accepted_risk") && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <div>
                <p className="font-semibold uppercase tracking-wide">
                  Suppressed ({finding.status.replace("_", " ")})
                </p>
                {finding.suppressionReason && (
                  <p className="mt-1 text-amber-100/90">Reason: {finding.suppressionReason}</p>
                )}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void onUpdateStatus(finding.id, "open")}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reopen
              </Button>
            </div>
          )}

          <section className="space-y-1.5">
            <h3 className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
              Description
            </h3>
            <p className="leading-relaxed text-[#E4E4E7]">{finding.description}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
              Evidence
            </h3>
            <p className="rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-3 font-mono text-xs text-[#A1A1AA]">
              {finding.evidence}
            </p>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#141414] p-3.5">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                Why It Matters
              </h3>
              <p className="text-xs leading-relaxed text-[#A1A1AA]">{finding.whyItMatters}</p>
            </section>
            <section className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#141414] p-3.5">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                Remediation
              </h3>
              <p className="text-xs leading-relaxed text-[#A1A1AA]">{finding.remediation}</p>
            </section>
          </div>

          {finding.suggestedFix && (
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                  Suggested Fix (Diff)
                </h3>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => void handleCopyFix()}>
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy Fix"}
                  </Button>
                  {onApplyFix && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={verifyingFix}
                      onClick={() => {
                        setVerifyingFix(true);
                        setVerifyMessage(null);
                        void Promise.resolve(onApplyFix(finding))
                          .then((res) => {
                            if (res && typeof res.verified === "boolean") {
                              setVerifyMessage({
                                verified: res.verified,
                                text: res.verified
                                  ? "Fix verified by deterministic engine and applied."
                                  : "Warning: rule still triggered after patch; review manually.",
                              });
                            }
                          })
                          .finally(() => setVerifyingFix(false));
                      }}
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {verifyingFix ? "Verifying..." : "Verify & Apply Fix"}
                    </Button>
                  )}
                </div>
              </div>
              {verifyMessage && (
                <p
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    verifyMessage.verified
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {verifyMessage.text}
                </p>
              )}
              <DiffViewer
                before={finding.suggestedFix.before}
                after={finding.suggestedFix.after}
                language={language}
              />
            </section>
          )}

          {finding.references.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                References
              </h3>
              <div className="flex flex-wrap gap-2">
                {finding.references.map((ref) => (
                  <span
                    key={ref}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#141414] px-2.5 py-1 font-mono text-[11px] text-[#A1A1AA]"
                  >
                    <ExternalLink className="h-3 w-3 text-[#71717A]" />
                    {ref}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-white/[0.08] bg-[#0A0A0A] p-3 font-mono text-[11px] text-[#71717A]">
            Fingerprint: <span className="text-[#A1A1AA]">{finding.fingerprint}</span>
          </section>

          {/* Suppression workflow */}
          {finding.status === "open" && (
            <section className="space-y-3 border-t border-white/[0.08] pt-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSuppressionMode("false_positive")}
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  Mark false positive
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSuppressionMode("accepted_risk")}
                >
                  Accept risk
                </Button>
              </div>

              {suppressionMode && (
                <div className="space-y-2.5 rounded-xl border border-white/[0.1] bg-[#141414] p-3.5">
                  <p className="text-xs font-medium text-white">
                    {suppressionMode === "false_positive"
                      ? "Log False Positive Reason"
                      : "Log Accepted Risk Justification"}
                  </p>
                  <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain why this finding is suppressed (logged for audit, visible under Suppressed filter)..."
                    rows={2}
                  />
                  {reasonError && <p className="text-xs text-[#F43F3A]">{reasonError}</p>}
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleSuppressSubmit()}
                    >
                      Confirm &amp; Log
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSuppressionMode(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
