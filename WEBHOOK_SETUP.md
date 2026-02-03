# GitHub Webhook Setup Guide

## Overview
The system now works **fully autonomously**:
- Fetches only "To Do" issues from Jira
- Automatically generates code, commits, and creates PRs
- Listens for GitHub PR events to update Jira status

## Jira Status Workflow

```
To Do → In Progress → In Review → Done
  ↑                                  |
  └──────────────────────────────────┘
         (if PR rejected)
```

### Status Transitions:
1. **To Do → In Progress**: When AI starts generating solution
2. **In Progress → In Review**: When PR is created automatically
3. **In Review → Done**: When PR is **merged** in GitHub
4. **In Review → To Do**: When PR is **closed without merging**

## GitHub Webhook Configuration

### Step 1: Get Your Server URL
If running locally, you need a public URL using ngrok or similar:
```bash
ngrok http 3000
```
Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### Step 2: Configure GitHub Webhook

1. Go to your GitHub repository: `https://github.com/harish00506/test_AI_Jira`
2. Click **Settings** → **Webhooks** → **Add webhook**
3. Configure:
   - **Payload URL**: `https://your-server.com/api/webhook/github`
   - **Content type**: `application/json`
   - **Secret**: (leave empty for now)
   - **Which events**: Select "Let me select individual events"
     - ✅ **Pull requests** (only this one needed)
   - **Active**: ✅ Checked

4. Click **Add webhook**

### Step 3: Test the Workflow

1. Open your web app: `http://localhost:3000`
2. Fetch issues (only "To Do" issues will appear)
3. Select a task and click "Generate AI Solution"
4. System will automatically:
   - Generate code
   - Commit to GitHub (ai branch)
   - Create a Pull Request
   - Update Jira to "In Review"

5. In GitHub, you can:
   - **Merge PR** → Jira updates to "Done" ✅
   - **Close PR** → Jira reverts to "To Do" 🔄

## Security (Optional)

To secure your webhook, add a secret:

1. Generate a secret:
```bash
openssl rand -hex 20
```

2. Add to `.env`:
```env
GITHUB_WEBHOOK_SECRET=your-secret-here
```

3. Add to GitHub webhook configuration under "Secret"

4. Update webhook handler to verify signature (code provided separately)

## Troubleshooting

### Webhook not firing?
- Check GitHub webhook delivery status: Settings → Webhooks → Recent Deliveries
- Ensure server is publicly accessible
- Check server logs for incoming webhook requests

### Jira status not updating?
- Verify Jira permissions allow status transitions
- Check server logs for error messages
- Ensure issue key format in PR title: `[SCRUM-7] Title`

### AI processing wrong issues?
- System only processes "To Do" issues
- If issue appears in list but shouldn't, check Jira board configuration

## Example PR Title Format

The system extracts the issue key from PR titles:
```
[SCRUM-7] Create a React counter app with Increase, Decrease, and Reset buttons
```

The pattern `[ISSUE-KEY]` is automatically added by the system when creating PRs.
