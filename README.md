<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/ccff98ec-05b9-457b-924d-f5f9c3eafb31

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `DATABASE_URL` in `.env.local` (hosted or local Postgres).
3. Run the app:
   `npm run dev`

## Deploy On Render

1. Push this repo to GitHub.
2. In Render, click `New +` -> `Blueprint`.
3. Select this repository (Render will read [`render.yaml`](render.yaml)).
4. Add `DATABASE_URL` in Render environment variables.
5. Deploy.

Notes:
- The app listens on `PORT` automatically in Render.
- This app now uses Postgres for persistent auth/data.
- For a free hosted Postgres, use Neon or Supabase and paste the connection string into `DATABASE_URL`.
- If your provider URL includes `sslmode=...`, this server normalizes it automatically and applies SSL in code.
