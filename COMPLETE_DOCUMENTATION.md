# 📚 Complete Documentation - Jira AI Problem Solver

## Overview

You have built a **fully autonomous AI development workflow** that:
1. Fetches Jira issues
2. Generates solutions using Groq AI
3. Commits code to GitHub
4. Creates pull requests
5. Automatically updates Jira status (with webhook configuration)

This document explains everything and how to complete the setup.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Your Web Application                          │
│               (Backend: Node.js/Express)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐   │
│  │   Jira     │  │  Groq AI   │  │  GitHub    │  │  Browser │   │
│  │   Service  │  │  Service   │  │  Service   │  │   UI     │   │
│  └────────────┘  └────────────┘  └────────────┘  └──────────┘   │
│                                                                   │
├─────────────────────────────────────────────────────────────────┤
│  External APIs                                                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌────────────────────┐  ┌─────────────────────┐  ┌──────────┐  │
│  │ Jira Cloud API     │  │ Groq Cloud API      │  │ GitHub   │  │
│  │ (Status Updates)   │  │ (AI Generation)     │  │ API & WH │  │
│  └────────────────────┘  └─────────────────────┘  └──────────┘  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Service Files & Responsibilities

### Core Services (`src/services/`)

#### `jira.js` - Jira Integration
```javascript
// Key Functions:
fetchIssues()              // Get all "To Do" issues
getIssueStatus(issueKey)   // Current status
transitionIssue(key, to)   // Move between statuses
  - To Do
  - In Progress
  - In Review
  - Done
```

**Status Workflow:**
- `To Do` → `In Progress` (when generating solution)
- `In Progress` → `In Review` (immediately after code generation)
- `In Review` → `Done` (when PR is merged via webhook)
- `Done` → Never reverts (protected)

#### `groq.js` - AI Code Generation
```javascript
// Key Functions:
generateSolution(issue, repo) // Generate code for issue
  - Analyzes issue description
  - Gets repository context
  - Generates multi-file solutions
  - Limits output to GROQ_MAX_TOKENS=8192
```

#### `github.js` - GitHub Integration
```javascript
// Key Functions:
getIssueBranchName(issueKey)      // Returns "ai/SCRUM-7"
ensureIssueBranch(issueKey)       // Create per-issue branch
commitSolution(solution, branch)  // Commit generated code
createPullRequest(issueKey, title, branch)  // Create PR
getPullRequest(prNumber)          // Verify merge status via API
```

**Branch Strategy:**
- Each issue gets its own branch: `ai/{ISSUE_KEY}`
- Example: `ai/SCRUM-13`, `ai/SCRUM-7`
- Avoids conflicts from multiple concurrent solutions
- Easy to track which PR fixes which issue

### API Routes (`src/routes/api.js`)

#### Workflow Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/jira/status/:issueKey` | GET | Get current issue status |
| `/jira/transitions/:issueKey` | GET | Available status transitions |
| `/jira/update-status` | PUT | Manually update status |
| `/solve` | POST | **Main endpoint** - Generate solution + create PR |
| `/health` | GET | Check service connectivity |
| `/webhook/github` | POST | **Webhook endpoint** - Receive PR merge notifications |
| `/webhook/github/last` | GET | Debug - View last webhook payload |

#### `/api/solve` Endpoint (Main Workflow)
```
Input:  { issueKey: "SCRUM-13" }
Process:
  1. Fetch issue details from Jira
  2. Get repository context
  3. Generate solution with Groq AI
  4. Update Jira: To Do → In Progress
  5. Create per-issue branch (ai/SCRUM-13)
  6. Commit solution to branch
  7. Create pull request
  8. Update Jira: In Progress → In Review
Output: { 
  prUrl: "https://github.com/...",
  status: "In Review"
}
```

#### `/api/webhook/github` Endpoint (Automation)
```
Receives: GitHub Pull Request webhook
  {
    action: "closed",
    pull_request: {
      merged: true,
      title: "[SCRUM-13] Fix button color",
      number: 42
    }
  }

Process:
  1. Check action === "closed"
  2. Extract issue key from PR title: [ISSUE-KEY]
  3. Verify PR was actually merged (API fallback)
  4. Update Jira: In Review → Done
  
Output: Issue transitions to "Done"
```

---

## The Complete Workflow

### Phase 1: User Initiates
```
User selects issue in web UI
User clicks "Generate Solution"
```

### Phase 2: Automatic Processing
```
1. API /solve receives request
2. Fetches issue from Jira
3. Analyzes issue description
4. Calls Groq AI for solution
5. Receives generated code
6. Updates Jira to "In Progress"
7. Creates branch ai/ISSUE-KEY
8. Commits code to branch
9. Creates pull request on GitHub
10. Updates Jira to "In Review"
11. Returns PR URL to user
```

### Phase 3: Code Review (Manual)
```
User reviews PR on GitHub
User merges PR (or closes without merge)
GitHub sends webhook notification
```

### Phase 4: Automatic Completion
```
1. Server receives webhook from GitHub
2. Parses PR title for [ISSUE-KEY]
3. Verifies PR was merged (GitHub API)
4. Calls Jira API to transition to "Done"
5. Issue moves to "Done" status
6. Workflow complete ✅
```

---

## Current Status

### ✅ Fully Implemented & Working

**Jira Integration:**
- ✅ Fetch "To Do" issues with correct filtering
- ✅ Check current status of any issue
- ✅ Transition issues between all 4 statuses
- ✅ "Done" status protected (never reverts)
- ✅ All Jira API calls tested and working

**Groq AI:**
- ✅ Multi-file code generation
- ✅ Repository context awareness
- ✅ Proper token limiting (8192 tokens)
- ✅ Clean solution formatting
- ✅ Error handling for rate limits

**GitHub Integration:**
- ✅ Per-issue branch creation (ai/ISSUE-KEY)
- ✅ Code commits to branches
- ✅ Pull request creation with proper titles
- ✅ GitHub API merge verification
- ✅ Token authentication working

**UI & Frontend:**
- ✅ Issue listing with status colors
- ✅ Issue selection and details display
- ✅ Solution generation trigger
- ✅ Markdown-like rendering of AI output
- ✅ Code block syntax highlighting
- ✅ File tabs for multi-file solutions
- ✅ GitHub PR links
- ✅ Service health indicators
- ✅ **NEW:** Webhook setup instructions banner

**Webhook Handler:**
- ✅ Webhook endpoint implemented
- ✅ PR title parsing for issue key
- ✅ Merge detection logic
- ✅ GitHub API fallback verification
- ✅ Jira status transition on merge
- ✅ Proper logging and debugging

### ⏳ Requires User Action (5 Minutes)

**GitHub Webhook Delivery:**
- ❌ Webhook not reaching localhost (expected)
- ⏳ Need ngrok to expose local server publicly
- ⏳ Need to configure GitHub webhook URL with ngrok
- ⏳ After setup: Automatic delivery ✅

---

## Installation & Setup

### Prerequisites
- Node.js v14+ installed
- Npm or yarn
- Jira Cloud account with API token
- GitHub personal access token
- Groq API key

### Environment Setup

Create `.env` file in project root:
```env
# Jira Configuration
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=your_jira_api_token

# Groq AI Configuration
GROQ_API_KEY=your_groq_api_key
GROQ_MAX_TOKENS=8192

# GitHub Configuration
GITHUB_TOKEN=your_github_personal_token
GITHUB_OWNER=your-username
GITHUB_REPO=your-repository-name

# Webhook Secret (optional)
GITHUB_WEBHOOK_SECRET=your_webhook_secret

# Server Configuration
PORT=3000
NODE_ENV=development
```

### Running the Server

```bash
# Install dependencies
npm install

# Start server
npm start
# OR
node server.js

# Server will be available at http://localhost:3000
```

---

## GitHub Webhook Setup (The Final Step)

### Why Webhooks Are Needed

Your server is running on `localhost:3000`, which GitHub cannot reach. To enable automatic Jira updates on PR merge:

1. **Expose** your local server to the internet using ngrok
2. **Configure** GitHub webhook to point to the ngrok URL
3. **Test** by merging a PR

### Step-by-Step Setup

#### 1. Download & Run ngrok
```bash
# Download from https://ngrok.com/download

# Run ngrok to expose port 3000
ngrok http 3000

# Output shows:
# Forwarding    https://abc123def456.ngrok.io -> http://localhost:3000
```

#### 2. Add GitHub Webhook
1. Go to your GitHub repo
2. Settings → Webhooks → Add webhook
3. Fill in:
   - **Payload URL:** `https://your-ngrok-id.ngrok.io/api/webhook/github`
   - **Content type:** `application/json`
   - **Events:** Select "Pull requests" only
   - **Active:** ✅ Checked
4. Click "Add webhook"

#### 3. Important: PR Title Format
Your PR titles MUST include the issue key in brackets at the start:
```
✅ [SCRUM-13] Fix button color issue
✅ [ISSUE-42] Add user authentication
❌ SCRUM-13 Fix button color    (no brackets)
❌ Fix SCRUM-13 button          (brackets wrong position)
```

#### 4. Test the Setup
1. Create a test issue in Jira
2. Generate solution in your web app
3. Merge the created PR
4. Check if Jira issue moves to "Done"

If it works: Celebration 🎉
If not: Check GitHub webhook "Recent Deliveries" for error details

---

## Troubleshooting Guide

### Problem: Jira Issue Not Moving to "Done"

**Checklist:**
- [ ] GitHub webhook URL is set correctly in repo settings
- [ ] ngrok is running (`ngrok http 3000`)
- [ ] PR title starts with `[ISSUE-KEY]` in brackets
- [ ] GitHub webhook "Recent Deliveries" shows ✅ (not ❌)
- [ ] Server is running and responsive

**Debug Steps:**
1. Visit `http://localhost:3000/api/webhook/github/last`
   - Should show the last webhook payload
   - If 404: No webhooks received yet
2. Check GitHub webhook "Recent Deliveries"
   - Click a delivery to see request/response
   - Response should be HTTP 200
3. Check server logs for webhook processing messages

### Problem: ngrok URL Invalid

- ngrok free tier generates new URL each restart
- Solution: Restart ngrok and update GitHub webhook URL
- **Better:** Use paid ngrok for persistent URL

### Problem: Wrong Branch Created

- Solution must be in "To Do" status before generating
- Check that your `.env` GITHUB_OWNER and GITHUB_REPO are correct
- Verify GitHub token has sufficient permissions

### Problem: Groq API Returns Error

- Check `GROQ_API_KEY` is valid in `.env`
- Verify API key has not exceeded rate limits
- Check Groq dashboard for account status

### Problem: Jira API Returns 401 Unauthorized

- Verify `JIRA_API_TOKEN` in `.env`
- Confirm `JIRA_BASE_URL` matches your instance
- Verify email address is correct
- Regenerate token if expired (90 days)

---

## Performance & Limitations

### Groq AI (8192 Token Limit)
- Maximum tokens per request: 8192
- Limits response size for multi-file solutions
- Large projects may need multiple requests
- Solutions are optimized for token efficiency

### GitHub API Rate Limits
- 5,000 requests/hour (authenticated)
- Creating PR + commits ≈ 3-4 requests per issue
- Should be no issue for normal usage

### Jira API Rate Limits
- Usually 1000s of requests/hour
- Minimal usage in this workflow
- No concerns for normal usage

---

## API Reference

### Health Check
```bash
GET /api/health

Response:
{
  "status": "ok",
  "services": {
    "jira": true,
    "groq": true,
    "github": true
  }
}
```

### Get Issue Status
```bash
GET /api/jira/status/SCRUM-13

Response:
{
  "issueKey": "SCRUM-13",
  "status": "In Review"
}
```

### Generate Solution (Main Workflow)
```bash
POST /api/solve
Content-Type: application/json

{
  "issueKey": "SCRUM-13"
}

Response:
{
  "issueKey": "SCRUM-13",
  "status": "In Review",
  "prUrl": "https://github.com/...",
  "branchName": "ai/SCRUM-13"
}
```

### Webhook (Receives from GitHub)
```bash
POST /api/webhook/github
Content-Type: application/json

{
  "action": "closed",
  "pull_request": {
    "title": "[SCRUM-13] Fix button color",
    "merged": true,
    "number": 42
  }
}

Response: 200 OK
```

---

## File Structure

```
trying jira api/
│
├── src/
│   ├── routes/
│   │   └── api.js              # All API endpoints
│   │
│   ├── services/
│   │   ├── jira.js             # Jira API integration
│   │   ├── groq.js             # Groq AI integration
│   │   └── github.js           # GitHub API integration
│   │
│   ├── config/
│   │   └── env.js              # Environment configuration
│   │
│   └── middleware/
│       └── auth.js             # API authentication
│
├── public/
│   ├── index.html              # Web interface
│   ├── app.js                  # Frontend logic
│   └── style.css               # Styling
│
├── .env                        # Credentials (not in git)
├── .gitignore                  # Git ignore rules
├── package.json                # Dependencies
├── server.js                   # Main server file
│
└── docs/
    ├── WEBHOOK_SETUP_GUIDE.md        # Complete setup instructions
    ├── WEBHOOK_QUICK_REFERENCE.md    # Quick reference
    └── SETUP_SUMMARY.md              # Overview
```

---

## Next Steps

1. **Read:** [WEBHOOK_SETUP_GUIDE.md](./WEBHOOK_SETUP_GUIDE.md)
2. **Install ngrok** from https://ngrok.com/download
3. **Configure GitHub webhook** with ngrok URL
4. **Test** with a PR merge
5. **Enjoy** fully automated workflow! 🚀

---

## Support Resources

- **Jira API Docs:** https://developer.atlassian.com/cloud/jira/rest/v3
- **GitHub Webhooks:** https://docs.github.com/en/developers/webhooks-and-events/webhooks
- **Groq API:** https://console.groq.com/docs
- **ngrok Docs:** https://ngrok.com/docs

---

**Your system is production-ready. You're just one webhook configuration away from complete automation!** 🎯
