"use client";

import dynamic from "next/dynamic";

const MonacoDiffEditor = dynamic(
  () => import("@monaco-editor/react").then((mod) => mod.DiffEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[220px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#0A0A0A] font-mono text-xs text-[#71717A]">
        Loading diff viewer...
      </div>
    ),
  }
);

export function DiffViewer({
  before,
  after,
  language,
  height = "220px",
}: {
  before: string;
  after: string;
  language: string;
  height?: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
      <MonacoDiffEditor
        height={height}
        language={language}
        original={before}
        modified={after}
        theme="vs-dark"
        options={{
          readOnly: true,
          renderSideBySide: true,
          minimap: { enabled: false },
          fontSize: 12,
          fontFamily: "var(--font-jetbrains-mono), JetBrains Mono, monospace",
          scrollBeyondLastLine: false,
          automaticLayout: true,
        }}
      />
    </div>
  );
}
