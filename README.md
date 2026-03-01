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
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy On Render

1. Push this repo to GitHub.
2. In Render, click `New +` -> `Blueprint`.
3. Select this repository (Render will read [`render.yaml`](render.yaml)).
4. Set `GEMINI_API_KEY` in the Render environment variables.
5. Deploy.

Notes:
- The app listens on `PORT` automatically in Render.
- SQLite persists at `/var/data/habits.db` using Render disk via `DB_PATH`.
