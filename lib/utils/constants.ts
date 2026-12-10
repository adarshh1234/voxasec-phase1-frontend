import type {
  AnalysisChecks,
  Confidence,
  FindingCategory,
  PackageStatus,
  Severity,
  SourceAgent,
} from "@/types";

export const SEVERITY_ORDER: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

export const SEVERITY_META: Record<
  Severity,
  { label: string; color: string; bgClass: string; textClass: string; borderClass: string }
> = {
  CRITICAL: {
    label: "Critical",
    color: "#F43F3A",
    bgClass: "bg-[#F43F3A]/15",
    textClass: "text-[#F43F3A]",
    borderClass: "border-[#F43F3A]/40",
  },
  HIGH: {
    label: "High",
    color: "#FB923C",
    bgClass: "bg-[#FB923C]/15",
    textClass: "text-[#FB923C]",
    borderClass: "border-[#FB923C]/40",
  },
  MEDIUM: {
    label: "Medium",
    color: "#FACC15",
    bgClass: "bg-[#FACC15]/15",
    textClass: "text-[#FACC15]",
    borderClass: "border-[#FACC15]/40",
  },
  LOW: {
    label: "Low",
    color: "#60A5FA",
    bgClass: "bg-[#60A5FA]/15",
    textClass: "text-[#60A5FA]",
    borderClass: "border-[#60A5FA]/40",
  },
  INFO: {
    label: "Info",
    color: "#71717A",
    bgClass: "bg-[#71717A]/15",
    textClass: "text-[#A1A1AA]",
    borderClass: "border-[#71717A]/40",
  },
};

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  CONFIRMED: "Confirmed",
  HIGH: "High Confidence",
  MEDIUM: "Medium Confidence",
  LOW: "Low Confidence",
};

export const CATEGORY_LABELS: Record<FindingCategory, string> = {
  bugs_logic: "Bugs & Logic Errors",
  security_vulnerability: "Security Vulnerabilities",
  secrets_credentials: "Secrets & Credentials",
  hallucinated_package: "Hallucinated / Unsafe Packages",
  insecure_config: "Insecure Config",
  performance: "Performance",
  deprecated_api: "Deprecated / Nonexistent APIs",
  code_quality: "Code Quality",
};

export const SOURCE_AGENT_OPTIONS: { value: SourceAgent; label: string }[] = [
  { value: "cursor", label: "Cursor" },
  { value: "claude", label: "Claude" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "antigravity", label: "Antigravity" },
  { value: "copilot", label: "GitHub Copilot" },
  { value: "gemini", label: "Gemini" },
  { value: "devin", label: "Devin" },
  { value: "other", label: "Other AI Agent" },
  { value: "unknown", label: "Unknown / Unspecified" },
];

export const PACKAGE_STATUS_META: Record<
  PackageStatus,
  { label: string; className: string }
> = {
  KNOWN: {
    label: "KNOWN",
    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  UNKNOWN: {
    label: "UNKNOWN",
    className: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  },
  UNAVAILABLE: {
    label: "UNAVAILABLE",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  SUSPICIOUS: {
    label: "SUSPICIOUS",
    className: "bg-[#FB923C]/15 text-[#FB923C] border-[#FB923C]/30",
  },
  MALICIOUS: {
    label: "MALICIOUS",
    className: "bg-[#F43F3A]/15 text-[#F43F3A] border-[#F43F3A]/40",
  },
};

export const DEFAULT_ANALYSIS_CHECKS: AnalysisChecks = {
  bugs_logic: true,
  security_vulnerability: true,
  secrets_credentials: true,
  hallucinated_package: true,
  insecure_config: true,
  performance: true,
  deprecated_api: true,
  code_quality: true,
};
