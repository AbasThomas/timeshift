"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { docNeighbors, docs, docSections, getDoc } from "../lib/docs";
import { CopyButton } from "./ui";

function renderInline(text: string): React.ReactNode {
  // `code` and **bold** and [links](/docs/x)
  const parts: React.ReactNode[] = [];
  const regex = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[0.85em] text-purple-300"
        >
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith("**")) {
      parts.push(
        <strong key={key++} className="text-zinc-100">
          {tok.slice(2, -2)}
        </strong>,
      );
    } else {
      const linkMatch = tok.match(/\[([^\]]+)\]\(([^)]+)\)/);
      if (linkMatch) {
        parts.push(
          <Link
            key={key++}
            href={linkMatch[2]}
            className="text-purple-400 hover:text-purple-300"
          >
            {linkMatch[1]}
          </Link>,
        );
      }
    }
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function DocArticleView({ slug }: { slug: string }) {
  const doc = getDoc(slug);
  const { prev, next } = docNeighbors(slug);

  if (!doc) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold text-zinc-100">
          Article not found
        </h1>
        <Link
          href="/docs"
          className="mt-4 inline-block text-purple-400"
        >
          Back to documentation
        </Link>
      </div>
    );
  }

  // Parse body: ## headings, ``` code fences, tables, lists, paragraphs
  const lines = doc.body.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      const code = codeLines.join("\n");
      blocks.push(
        <div
          key={key++}
          className="my-4 overflow-hidden rounded-xl border border-white/10 bg-[#020204]"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0a0a0c]/60 px-4 py-2">
            <span className="text-xs text-zinc-500">{lang || "code"}</span>
            <CopyButton text={code} />
          </div>
          <pre className="overflow-x-auto p-4 text-sm leading-relaxed text-zinc-200">
            <code>{code}</code>
          </pre>
        </div>,
      );
      continue;
    }

    if (line.startsWith("## ")) {
      blocks.push(
        <h2
          key={key++}
          className="mt-10 mb-3 text-xl font-bold text-zinc-100"
        >
          {renderInline(line.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }

    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        tableLines.push(lines[i]);
        i++;
      }
      const rows = tableLines
        .filter((l) => !/^\|[\s-|]+\|$/.test(l))
        .map((l) =>
          l
            .split("|")
            .slice(1, -1)
            .map((c) => c.trim()),
        );
      blocks.push(
        <div
          key={key++}
          className="my-4 overflow-x-auto rounded-xl border border-white/10"
        >
          <table className="w-full text-sm">
            <tbody className="divide-y divide-white/10">
              {rows.map((r, ri) => (
                <tr
                  key={ri}
                  className={ri === 0 ? "bg-[#0a0a0c]/80" : ""}
                >
                  {r.map((c, ci) => (
                    <td
                      key={ci}
                      className={`px-4 py-2.5 ${
                        ri === 0
                          ? "font-medium text-zinc-200"
                          : "text-zinc-400"
                      }`}
                    >
                      {renderInline(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^[-*] /.test(line) || /^\d+\. /.test(line)) {
      const items: string[] = [];
      const ordered = /^\d+\. /.test(line);
      while (
        i < lines.length &&
        (/^[-*] /.test(lines[i]) || /^\d+\. /.test(lines[i]))
      ) {
        items.push(lines[i].replace(/^[-*] |^\d+\. /, ""));
        i++;
      }
      blocks.push(
        ordered ? (
          <ol
            key={key++}
            className="my-4 list-decimal space-y-2 pl-6 text-zinc-300"
          >
            {items.map((it, j) => (
              <li key={j}>{renderInline(it)}</li>
            ))}
          </ol>
        ) : (
          <ul
            key={key++}
            className="my-4 list-disc space-y-2 pl-6 text-zinc-300"
          >
            {items.map((it, j) => (
              <li key={j}>{renderInline(it)}</li>
            ))}
          </ul>
        ),
      );
      continue;
    }

    if (line.trim() === "") {
      i++;
      continue;
    }

    if (line.startsWith("> ")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) {
        quote.push(lines[i].slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={key++}
          className="my-4 rounded-r-lg border-l-2 border-purple-500 bg-purple-500/5 px-4 py-3 text-sm text-zinc-300"
        >
          {quote.map((q, j) => (
            <p key={j}>{renderInline(q)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // paragraph — collect until blank/structural line
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith("```") &&
      !lines[i].startsWith("|") &&
      !/^[-*] |^\d+\. /.test(lines[i]) &&
      !lines[i].startsWith("> ")
    ) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={key++} className="my-3 leading-relaxed text-zinc-300">
        {renderInline(para.join(" "))}
      </p>,
    );
  }

  return (
    <article className="min-w-0 flex-1">
      <h1 className="text-3xl font-black tracking-tight text-zinc-50">
        {doc.title}
      </h1>
      <p className="mt-2 text-zinc-400">{doc.description}</p>
      <div className="mt-8">{blocks}</div>

      <div className="mt-12 flex items-center justify-between border-t border-white/10 pt-6">
        {prev ? (
          <Link
            href={`/docs/${prev.slug}`}
            className="text-sm text-zinc-400 hover:text-purple-300"
          >
            ← {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/docs/${next.slug}`}
            className="text-sm text-purple-400 hover:text-purple-300"
          >
            {next.title} →
          </Link>
        )}
      </div>
    </article>
  );
}

export function DocsSidebar() {
  const params = useParams<{ slug?: string }>();
  const current = params?.slug;
  const [query, setQuery] = useState("");

  const filtered = docs.filter(
    (d) =>
      !query ||
      d.title.toLowerCase().includes(query.toLowerCase()) ||
      d.description.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <aside className="w-56 shrink-0">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search docs…"
        className="mb-4 w-full rounded-lg border border-white/10 bg-[#0a0a0c] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-purple-400 focus:outline-none"
      />
      {docSections.map((section) => {
        const items = filtered.filter((d) => d.section === section);
        if (items.length === 0) return null;
        return (
          <div key={section} className="mb-5">
            <p className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-zinc-600">
              {section}
            </p>
            <ul className="space-y-0.5">
              {items.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/docs/${d.slug}`}
                    className={`block rounded-lg px-2 py-1.5 text-sm transition-colors ${
                      current === d.slug
                        ? "bg-purple-400/10 font-medium text-purple-300"
                        : "text-zinc-400 hover:bg-[#0a0a0c] hover:text-zinc-100"
                    }`}
                  >
                    {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </aside>
  );
}

export function DocsShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-6xl gap-8 px-4 py-10 sm:px-6">
      <DocsSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
