# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

コーディングチェッカーRD — a pre-delivery coding quality checker for web designers. Users upload coding rule documents (PDF/text) and source files (HTML/CSS/JS or ZIP), then the app uses Gemini AI to analyze the code against those rules and general best practices. Results are shown as a report with issues and auto-corrected file suggestions.

## Commands

- `npm run dev` — Start dev server on port 3000 (Vite)
- `npm run build` — Production build
- `npm run lint` — Type-check only (`tsc --noEmit`), no ESLint configured
- `npm run preview` — Preview production build

## Environment

- Requires `GEMINI_API_KEY` set in `.env.local`
- The key is injected at build time via Vite's `define` as `process.env.API_KEY` and `process.env.GEMINI_API_KEY`

## Tech Stack

- React 19 + TypeScript, bundled with Vite
- Tailwind CSS v4 (using `@tailwindcss/vite` plugin, configured in `index.css` with `@import "tailwindcss"`)
- Gemini AI via `@google/genai` SDK
- JSZip for client-side ZIP extraction
- lucide-react for icons
- Path alias: `@/*` maps to project root

## Architecture

**Single-page app with no routing.** The entire flow lives in `App.tsx`:

1. **RuleSection** (`components/RuleSection.tsx`) — Users upload rule documents (PDF/text) or type manual rules. On confirm, calls `summarizeRules()` which uses Gemini Flash to condense rules into a checklist. Has a checkbox for mobile-only site mode (SP one-source design).

2. **CodeSection** (`components/CodeSection.tsx`) — Drag-and-drop or file/folder picker for code files. Supports ZIP uploads. Deduplicates files by name.

3. **Report** (`components/Report.tsx`) — Displays check results with two tabs: issues list (error/warning/info) and corrected file contents with copy-to-clipboard.

**Service layer** (`services/gemini.ts`):
- `summarizeRules()` — Uses `gemini-3-flash-preview` to summarize uploaded rules into Japanese
- `checkCode()` — Uses `gemini-3-pro-preview` with structured JSON output (responseSchema) to analyze code files. Returns `CheckResult` with summary, issues array, and fixed file contents. Only text-based files with specific extensions are sent for analysis.

**File handling** (`utils/fileUtils.ts`):
- `readFile()` — Reads files as ArrayBuffer (PDF/images) or text (everything else)
- `processDroppedFiles()` — Handles ZIP extraction via JSZip, filters out `__MACOSX` and hidden files

**Types** (`types.ts`): `FileData`, `Issue`, `CheckResult`, `AppState`

## Key Conventions

- All user-facing text is in Japanese
- Tailwind custom theme colors defined in `index.css`: `--color-primary`, `--color-secondary`, `--color-accent`
- No test framework is configured
- No linter beyond TypeScript type-checking
