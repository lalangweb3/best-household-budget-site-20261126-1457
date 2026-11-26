// DompetKu — dossier builder (entrypoint).
// SPDX-License-Identifier: MIT
//
// Builds a makefun/dossier/v1 dossier from this repo: every text source
// file (within the byte budget) plus up to N screenshots (each within its
// byte budget), packed as one JSON document. Node standard library only
// (fs / path / crypto) — no dependencies, no network.

import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";

export const DOSSIER_SCHEMA = "makefun/dossier/v1" as const;

export interface DossierCaps {
  /** Maximum total UTF-8 bytes of text files included. Default 4194304. */
  text_max_bytes?: number;
  screenshots?: {
    /** Maximum number of screenshots included. Default 4. */
    max?: number;
    /** Maximum bytes per screenshot file. Default 262144. */
    max_bytes?: number;
  };
}

export interface DossierTextFile {
  /** Repo-relative path with forward slashes. */
  path: string;
  /** UTF-8 byte length of `text`. */
  bytes: number;
  /** Lowercase hex SHA-256 of the UTF-8 bytes. */
  sha256: string;
  /** File contents as UTF-8 text. */
  text: string;
}

export interface DossierScreenshot {
  /** Repo-relative path with forward slashes. */
  path: string;
  /** File size in bytes. */
  bytes: number;
  /** Lowercase hex SHA-256 of the raw file bytes. */
  sha256: string;
  /** Image MIME type, derived from the extension. */
  mime: string;
  /** Raw file bytes, base64-encoded. */
  data: string;
}

export interface DossierTotals {
  text_bytes: number;
  text_files: number;
  screenshot_bytes: number;
  screenshots: number;
  skipped_text_files: string[];
  skipped_screenshots: string[];
}

export interface Dossier {
  schema: typeof DOSSIER_SCHEMA;
  files: DossierTextFile[];
  screenshots: DossierScreenshot[];
  totals: DossierTotals;
}

const DEFAULT_TEXT_MAX_BYTES = 4194304;
const DEFAULT_SCREENSHOT_MAX = 4;
const DEFAULT_SCREENSHOT_MAX_BYTES = 262144;

/** Extensions treated as repo text (everything else is ignored). */
const TEXT_EXTENSIONS = new Set([
  ".html",
  ".css",
  ".js",
  ".ts",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".txt",
]);

/** Directories never walked (version control, dependencies, build output). */
const SKIP_DIRS = new Set([".git", "node_modules", ".makefun"]);

function toPosix(p: string): string {
  return p.split(path.sep).join("/");
}

function sha256Hex(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function mimeFor(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

function isImageFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return ext === ".png" || ext === ".jpg" || ext === ".jpeg" || ext === ".webp";
}

/** Recursively list every file under `dir`, repo-relative, sorted. */
function walkRepo(dir: string, base: string, out: string[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = toPosix(path.relative(base, full));
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkRepo(full, base, out);
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
}

/** Collect text files in path order until the byte budget runs out. */
function collectTextFiles(
  repoRoot: string,
  allFiles: string[],
  budget: number,
): { files: DossierTextFile[]; skipped: string[]; used: number } {
  const files: DossierTextFile[] = [];
  const skipped: string[] = [];
  let used = 0;
  for (const rel of allFiles) {
    if (rel.startsWith("screenshots/")) continue;
    if (!TEXT_EXTENSIONS.has(path.extname(rel).toLowerCase())) continue;
    let buf: Buffer;
    try {
      buf = fs.readFileSync(path.join(repoRoot, rel));
    } catch {
      skipped.push(rel);
      continue;
    }
    if (buf.includes(0)) {
      // Binary content slipped in under a text extension — skip it.
      skipped.push(rel);
      continue;
    }
    if (used + buf.length > budget) {
      skipped.push(rel);
      continue;
    }
    used += buf.length;
    files.push({
      path: rel,
      bytes: buf.length,
      sha256: sha256Hex(buf),
      text: buf.toString("utf8"),
    });
  }
  return { files, skipped, used };
}

/** Collect screenshots (base64) up to the count and per-file byte caps. */
function collectScreenshots(
  repoRoot: string,
  allFiles: string[],
  maxCount: number,
  maxBytes: number,
): { shots: DossierScreenshot[]; skipped: string[]; used: number } {
  const shots: DossierScreenshot[] = [];
  const skipped: string[] = [];
  let used = 0;
  const candidates = allFiles
    .filter((rel) => rel.startsWith("screenshots/") && isImageFile(rel))
    .sort();
  for (const rel of candidates) {
    if (shots.length >= maxCount) {
      skipped.push(rel);
      continue;
    }
    let buf: Buffer;
    try {
      buf = fs.readFileSync(path.join(repoRoot, rel));
    } catch {
      skipped.push(rel);
      continue;
    }
    if (buf.length > maxBytes) {
      skipped.push(rel);
      continue;
    }
    used += buf.length;
    shots.push({
      path: rel,
      bytes: buf.length,
      sha256: sha256Hex(buf),
      mime: mimeFor(rel),
      data: buf.toString("base64"),
    });
  }
  return { shots, skipped, used };
}

/**
 * Build the makefun/dossier/v1 dossier for the repo at `repoRoot`.
 *
 * Reads every text source file (up to `caps.text_max_bytes` UTF-8 bytes
 * in total) and up to `caps.screenshots.max` screenshots from
 * `screenshots/` (each up to `caps.screenshots.max_bytes` bytes),
 * and returns the dossier as UTF-8 JSON bytes.
 */
export function buildDossier(
  repoRoot: string,
  caps: DossierCaps = {},
): Uint8Array {
  const root = path.resolve(repoRoot);
  const textBudget =
    typeof caps.text_max_bytes === "number" && caps.text_max_bytes >= 0
      ? caps.text_max_bytes
      : DEFAULT_TEXT_MAX_BYTES;
  const shotMax =
    caps.screenshots &&
    typeof caps.screenshots.max === "number" &&
    caps.screenshots.max >= 0
      ? Math.floor(caps.screenshots.max)
      : DEFAULT_SCREENSHOT_MAX;
  const shotMaxBytes =
    caps.screenshots &&
    typeof caps.screenshots.max_bytes === "number" &&
    caps.screenshots.max_bytes >= 0
      ? caps.screenshots.max_bytes
      : DEFAULT_SCREENSHOT_MAX_BYTES;

  const allFiles: string[] = [];
  walkRepo(root, root, allFiles);
  allFiles.sort();

  const text = collectTextFiles(root, allFiles, textBudget);
  const shots = collectScreenshots(root, allFiles, shotMax, shotMaxBytes);

  const dossier: Dossier = {
    schema: DOSSIER_SCHEMA,
    files: text.files,
    screenshots: shots.shots,
    totals: {
      text_bytes: text.used,
      text_files: text.files.length,
      screenshot_bytes: shots.used,
      screenshots: shots.shots.length,
      skipped_text_files: text.skipped,
      skipped_screenshots: shots.skipped,
    },
  };

  return new TextEncoder().encode(JSON.stringify(dossier));
}

