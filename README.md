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

## Deploy To Another Environment (Render)

This project includes `render.yaml` for a separate environment deploy.

1. Push this repo to GitHub (already done on `main` in your case).
2. In Render, choose **New +** -> **Blueprint**.
3. Select this repository so Render reads `render.yaml`.
4. Add `GEMINI_API_KEY` when prompted.
5. Deploy.

Notes:
- The app now reads `PORT` from environment automatically.
- SQLite is persisted on Render disk at `/var/data/habits.db` via `DB_PATH`.
