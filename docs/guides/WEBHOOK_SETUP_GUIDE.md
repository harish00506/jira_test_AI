# 🔧 GitHub Webhook Setup Guide

This guide is a trimmed, docs-friendly copy of the webhook setup content. For full troubleshooting and screenshots, see `../reference/WEBHOOK_SETUP_GUIDE.md`.

Steps:
1. Run: `ngrok http 3000` and copy HTTPS URL
2. GitHub repo → Settings → Webhooks → Add webhook
3. Payload URL: `https://<your-ngrok-id>.ngrok.io/api/webhook/github`
4. Content type: `application/json` - Events: Pull requests
5. Click Add and verify Recent Deliveries

PR titles must start with `[ISSUE-KEY]` (e.g., `[SCRUM-13] Fix bug`)
