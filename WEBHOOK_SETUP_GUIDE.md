# 🔧 GitHub Webhook Setup Guide - Complete Automation

Your Jira-AI-GitHub integration is **90% complete**. The final step to enable fully automatic Jira status updates is to configure GitHub webhooks. This guide walks you through it step-by-step.

## ⚠️ Why Is This Needed?

Currently:
- ✅ Your server generates AI code and creates PRs automatically
- ✅ Your server can transition Jira issues to "In Review" immediately after code generation
- ❌ When a PR is merged in GitHub, your server **cannot be notified** because it's running on `localhost:3000`
- ❌ GitHub cannot reach local private addresses

**Solution:** Use **ngrok** to expose your local server to the internet so GitHub can send webhook notifications.

---

## Step 1️⃣: Install and Run ngrok

### 1. Download ngrok
Visit: https://ngrok.com/download
- Select your OS (Windows, Mac, Linux)
- Download and extract the zip file
- Add to PATH or note the directory

### 2. Run ngrok to expose port 3000
```bash
ngrok http 3000
```

### 3. Copy Your Public URL
You'll see output like:
```
Session Status                online
Account                       [your-email]
Version                       3.x.x
Region                        us
Latency                       45ms
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123def456.ngrok.io -> http://localhost:3000
```

**Copy the HTTPS URL:** `https://abc123def456.ngrok.io`

### 4. Keep ngrok Running
Leave the ngrok terminal open. It will maintain the tunnel while running.

---

## Step 2️⃣: Configure GitHub Webhook

### 1. Navigate to Your GitHub Repository
- Go to Settings → Webhooks (or `/settings/hooks`)

### 2. Click "Add webhook"

### 3. Fill in the Details

| Field | Value |
|-------|-------|
| **Payload URL** | `https://your-ngrok-id.ngrok.io/api/webhook/github` |
| **Content type** | `application/json` |
| **Events** | Select "**Pull requests**" only (unchecked: Pushes, Issues, etc.) |
| **Active** | ✅ Checked |

**Example Payload URL:**
```
https://abc123def456.ngrok.io/api/webhook/github
```

### 4. Click "Add webhook"

### 5. Verify Success
After adding, you'll see a ✅ checkmark next to the webhook. Click it to see recent deliveries.

---

## Step 3️⃣: Important - PR Title Format

For the webhook to work correctly, **your PR title MUST include the issue key in brackets**:

### ✅ Correct Format:
```
[SCRUM-13] Fix button color issue
[SCRUM-7] Add user authentication
[ISSUE-42] Refactor database schema
```

### ❌ Wrong Format:
```
SCRUM-13 Fix button color issue        (missing brackets)
Fix SCRUM-13 button color              (wrong position)
[scrum-13] Fix button                  (lowercase - depends on Jira)
```

The webhook parser looks for `[ISSUE-KEY]` at the **start of the PR title**.

---

## Step 4️⃣: Test the Automation

### 1. Create a Test Issue
Create a "To Do" issue in your Jira board (e.g., "Test automated update")

### 2. Generate Solution
- Select the issue in your web app
- Click "Generate Solution"
- Verify it moves to "In Progress" then "In Review"

### 3. Merge the PR
- Go to the auto-created GitHub PR (branch name: `ai/SCRUM-XX`)
- Review the code
- **Merge the PR** into main

### 4. Verify Automatic Update
- Go back to your Jira board
- The issue should **automatically move to "Done"** within 5-10 seconds
- No manual button clicks needed!

### 5. Check Webhook Delivery
- Go to GitHub Webhook settings → "Recent Deliveries"
- You should see a ✅ green checkmark for the merge event
- Response should be HTTP 200

---

## Step 5️⃣: Troubleshooting

### Issue: PR doesn't auto-transition to Done

**Checklist:**
- [ ] ngrok is running and showing a forwarding URL
- [ ] GitHub webhook is configured with correct ngrok URL
- [ ] PR title starts with `[ISSUE-KEY]` in brackets
- [ ] GitHub webhook "Recent Deliveries" shows ✅ (not ❌)
- [ ] Server health check shows all services ✅ Connected

**Debug:**
1. Check GitHub webhook response in "Recent Deliveries" tab
2. Look at server console for webhook processing logs
3. Visit `https://your-ngrok-id.ngrok.io/api/webhook/github/last` to see last payload

### Issue: ngrok connection drops

- ngrok tunnel may timeout (free tier)
- Solution: Restart ngrok: `ngrok http 3000`
- Note the new URL and update GitHub webhook

### Issue: Wrong PR is created

- Ensure issue is set to "To Do" before generating solution
- PR should be created from `ai/ISSUE-KEY` branch
- If wrong branch, manually delete PR and regenerate

---

## Step 6️⃣: Permanent Setup (Optional)

For longer-term use, consider:

### Option A: Upgrade ngrok
- Paid ngrok plan for persistent URLs
- Useful if you run your server 24/7

### Option B: Deploy to Production Server
- Use services like Heroku, Railway, DigitalOcean
- Server runs on public IP, no tunnel needed
- GitHub webhooks work directly

### Option C: Use GitHub Actions
- Alternative: Have GitHub Actions check PR merge status
- POST request back to your server or Jira API
- More complex but no external tunnel needed

---

## How It All Works Together

```
┌─────────────────────────────────────────────────────────────┐
│                    Your Web App (localhost)                  │
└─────────────────────────────────────────────────────────────┘
                            ↓
                         ngrok tunnel
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              https://abc123.ngrok.io                         │
│                    (Public Internet)                         │
└─────────────────────────────────────────────────────────────┘
                            ↓
                      GitHub Servers
                            ↓
                   [PR Merged Event]
                            ↓
                    POST to /api/webhook/github
                            ↓
┌─────────────────────────────────────────────────────────────┐
│               Your Server Receives Webhook                  │
│          1. Parses PR title for [ISSUE-KEY]                │
│          2. Calls Jira API to transition to "Done"         │
│          3. Issue auto-moves in your Jira board           │
└─────────────────────────────────────────────────────────────┘
```

---

## You're All Set! 🚀

Once webhook is configured:

1. **Every PR merge** automatically transitions the Jira issue to "Done"
2. **No manual API calls** needed
3. **Completely autonomous** workflow from task to solution to deployment
4. Your AI solves, commits code, creates PR, and on merge → Jira updates

Enjoy your fully automated AI development assistant! 🎉

---

## Questions?

Check the server logs for webhook processing details:
```bash
# Server output shows:
✅ [Webhook] PR merged: ai/SCRUM-13
🔎 Verified merged status via API
📝 Transitioning SCRUM-13 to Done
✅ Status updated successfully
```

The setup is complete when you see these logs in your server terminal!
