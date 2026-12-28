# markdown-preview

A web app for previewing Markdown with Mermaid diagrams, ERDs, KaTeX math and GFM tables. Free to use, no sign-in required.

Demo: https://markdown-preview-black-eta.vercel.app

## Features

- Nested folder tree in the left sidebar. Drag and drop documents and folders to reorganize them.
- Toolbar: New, Upload `.md`, Import from URL, Export `.md` / `.html` / `.zip`, and Share via a `/s/<id>` link with a one-click Copy link button.
- CodeMirror editor and live preview side by side, with three modes: Code, Split and Preview.
- Preview zoom from 40% to 300%, plus fullscreen.
- Three themes: Light, Dark and Sepia.
- Autosave after 800ms.

## Tech stack

Vite, React, TypeScript, Mermaid, CodeMirror, Supabase (database and anonymous sessions).

## Run locally

1. Create a Supabase project, open the SQL Editor and run `supabase/schema.sql`.
2. Go to Authentication -> Sign In / Providers and turn on **Allow anonymous sign-ins**.
3. Create the `.env` file:

   ```bash
   cp .env.example .env
   ```

   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings -> API Keys).
4. Install and start:

   ```bash
   npm install
   npm run dev
   ```

Production build: `npm run build`.

## Notes

- Each browser gets its own anonymous session. Clearing browser data loses edit access to old documents, so use Export or Share to keep a copy.
- Raw HTML in Markdown is disabled to prevent XSS on public documents.
- When deploying, rewrite every path to `index.html` (`vercel.json` already does this).

## Author

[sinhnguyen777](https://github.com/sinhnguyen777)
