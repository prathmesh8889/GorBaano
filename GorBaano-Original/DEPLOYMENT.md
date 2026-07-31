# GorBaano — Vercel Deployment

This folder is deployment-ready. It contains only the static website files, so
Vercel does not need Node.js, npm install, Vite, React, or a build command.

## Deploy with GitHub

1. Upload everything inside this folder to the root of a GitHub repository.
2. Open https://vercel.com/new and import that repository.
3. Select **Framework Preset: Other**.
4. Keep **Root Directory** as `./`.
5. Leave **Build Command**, **Output Directory**, and **Install Command** blank.
6. Click **Deploy**.

Public website: `https://YOUR-PROJECT.vercel.app/`

Admin panel: `https://YOUR-PROJECT.vercel.app/admin.html`

## Deploy with Vercel CLI

```powershell
npm install -g vercel
cd GorBaano-Vercel-Ready
vercel login
vercel --prod
```

Choose **Other** if the CLI asks for a framework, and do not add a build
command.

## Manual Supabase step after deployment

In Supabase open **Authentication → URL Configuration** and set:

```text
Site URL: https://YOUR-PROJECT.vercel.app
Redirect URL: https://YOUR-PROJECT.vercel.app/**
```

Optionally add this for local testing:

```text
http://localhost:3000/**
```

The Supabase URL and frontend-safe publishable key are already configured in
`supabase-config.js`. Never add a secret key, service-role key, or database
password to this folder.

## Before the final public launch

Replace placeholder phone, WhatsApp, email, address, social-media URLs, images,
and the placeholder video with the academy's real details and media.
