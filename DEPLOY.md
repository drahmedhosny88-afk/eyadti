# Deploy the Eyadti website (Vercel)

1. Put this project on GitHub (new repository, upload the contents of `eyadti-source.zip`, or push from git).
2. Go to vercel.com → **Add New… → Project** → import the repository.
3. Settings on the import screen:
   - **Root Directory:** `apps/web`
   - Framework: Next.js (auto-detected). Install/build commands: leave the defaults (pnpm is detected from the repo).
4. Click **Deploy**. You get a public `https://<name>.vercel.app` link; add your own domain later under **Settings → Domains**.

Arabic is the default at `/`, English at `/en`. All data is still the in-app sample layer (no backend);
doctor names, specialties and territories are real, fees and slots are placeholders.
