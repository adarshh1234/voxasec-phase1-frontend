export interface LanguageOption {
  id: string;
  label: string;
  extensions: string[];
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { id: "typescript", label: "TypeScript", extensions: [".ts", ".tsx", ".mts", ".cts"] },
  { id: "javascript", label: "JavaScript", extensions: [".js", ".jsx", ".mjs", ".cjs"] },
  { id: "python", label: "Python", extensions: [".py", ".pyw"] },
  { id: "go", label: "Go", extensions: [".go"] },
  { id: "java", label: "Java", extensions: [".java"] },
  { id: "rust", label: "Rust", extensions: [".rs"] },
  { id: "php", label: "PHP", extensions: [".php"] },
  { id: "csharp", label: "C#", extensions: [".cs"] },
  { id: "cpp", label: "C++", extensions: [".cpp", ".cc", ".cxx", ".hpp", ".h"] },
  { id: "c", label: "C", extensions: [".c"] },
  { id: "sql", label: "SQL", extensions: [".sql"] },
  { id: "dockerfile", label: "Dockerfile", extensions: ["Dockerfile", ".dockerfile"] },
  { id: "yaml", label: "YAML", extensions: [".yml", ".yaml"] },
  { id: "json", label: "JSON", extensions: [".json"] },
  { id: "shell", label: "Shell / Bash", extensions: [".sh", ".bash", ".zsh"] },
  { id: "powershell", label: "PowerShell", extensions: [".ps1", ".psm1"] },
  { id: "ruby", label: "Ruby", extensions: [".rb"] },
  { id: "kotlin", label: "Kotlin", extensions: [".kt", ".kts"] },
  { id: "swift", label: "Swift", extensions: [".swift"] },
  { id: "scala", label: "Scala", extensions: [".scala"] },
  { id: "dart", label: "Dart", extensions: [".dart"] },
  { id: "r", label: "R", extensions: [".r", ".R"] },
  { id: "perl", label: "Perl", extensions: [".pl", ".pm"] },
  { id: "lua", label: "Lua", extensions: [".lua"] },
  { id: "elixir", label: "Elixir", extensions: [".ex", ".exs"] },
  { id: "hcl", label: "Terraform (HCL)", extensions: [".tf", ".tfvars"] },
  { id: "graphql", label: "GraphQL", extensions: [".graphql", ".gql"] },
  { id: "html", label: "HTML", extensions: [".html", ".htm"] },
  { id: "css", label: "CSS", extensions: [".css", ".scss"] },
  { id: "xml", label: "XML", extensions: [".xml"] },
  { id: "markdown", label: "Markdown", extensions: [".md", ".mdx"] },
  { id: "ini", label: "TOML / INI", extensions: [".toml", ".ini", ".env"] },
];

export function detectLanguageFromFilename(filename: string): string | null {
  const lower = filename.toLowerCase();
  if (lower === "dockerfile" || lower.endsWith(".dockerfile")) return "dockerfile";
  for (const lang of SUPPORTED_LANGUAGES) {
    if (lang.extensions.some((ext) => lower.endsWith(ext.toLowerCase()))) {
      return lang.id;
    }
  }
  return null;
}

export function detectLanguageFromCode(code: string): string {
  const sample = code.slice(0, 2000);
  if (/^\s*FROM\s+[a-zA-Z0-9_./:-]+/m.test(sample) && /(RUN|COPY|CMD|EXPOSE|ENV)\s+/m.test(sample)) {
    return "dockerfile";
  }
  if (/(package\s+main|func\s+\w+\(|import\s+\(\s*")/m.test(sample)) return "go";
  if (/(fn\s+\w+\(|let\s+mut\s+|use\s+std::|println!\()/m.test(sample)) return "rust";
  if (/^\s*<\?php/m.test(sample) || /(\$_(GET|POST|SERVER)|echo\s+\$)/m.test(sample)) return "php";
  if (/(using\s+System;|namespace\s+[\w.]+;|public\s+class\s+\w+\s*:\s*)/m.test(sample)) return "csharp";
  if (/(public\s+class\s+\w+|System\.out\.println|import\s+java\.)/m.test(sample)) return "java";
  if (/(def\s+\w+\(.*\):|import\s+\w+|from\s+\w+\s+import\s+)/m.test(sample)) return "python";
  if (/(SELECT\s+.*\s+FROM\s+|INSERT\s+INTO\s+|CREATE\s+TABLE\s+)/i.test(sample)) return "sql";
  if (/(:\s*(string|number|boolean|Promise<)|interface\s+\w+\s*\{|type\s+\w+\s*=)/m.test(sample)) {
    return "typescript";
  }
  if (/(const\s+\w+\s*=|function\s+\w+\(|require\(|export\s+(default|const|function))/m.test(sample)) {
    return "javascript";
  }
  if (/^[\w-]+:\s+.+/m.test(sample) && !/[{};]/.test(sample)) return "yaml";
  if (/^\s*\{[\s\S]*"[\w-]+":/m.test(sample)) return "json";
  if (/^#!\/bin\/(ba)?sh/m.test(sample)) return "shell";
  return "typescript";
}
