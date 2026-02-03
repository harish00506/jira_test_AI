# ✅ Getting Started Checklist

Your Jira AI Problem Solver is **95% ready**. Use this checklist to complete the final setup!

## 📋 Pre-Setup Verification

Before you begin, make sure you have:

- [ ] Node.js v14+ installed
- [ ] A Jira Cloud account with API token access
- [ ] A GitHub repository (public or private)
- [ ] A GitHub personal access token with repo permissions
- [ ] A Groq API key (free tier available at https://console.groq.com)
- [ ] All three API tokens ready to copy

## 🚀 Installation & Configuration (10 minutes)

### Step 1: Verify Server is Running
- [ ] Terminal shows: `🚀 Server running on http://localhost:3000`
- [ ] All three services show ✅:
  - [ ] ✅ Jira configured: true
  - [ ] ✅ Groq configured: true
  - [ ] ✅ GitHub configured: true

### Step 2: Test Web Interface
- [ ] Open http://localhost:3000 in browser
- [ ] Page loads without errors
- [ ] You see the Jira AI Problem Solver header
- [ ] Status bar shows all services connected (green checks)

### Step 3: Test Issue Fetching
- [ ] Click "Fetch Issues" button
- [ ] Issues load from your Jira board
- [ ] You see at least one "To Do" issue
- [ ] Click on an issue to select it
- [ ] Issue details display correctly

## 🔧 Final Setup: GitHub Webhooks (5 minutes)

This is the **only remaining step** to enable fully automatic Jira updates!

### Step 1: Download & Install ngrok
- [ ] Visit https://ngrok.com/download
- [ ] Download ngrok for your OS (Windows/Mac/Linux)
- [ ] Extract the zip file
- [ ] Optional: Add ngrok to PATH for easier access

### Step 2: Run ngrok
- [ ] Open a **new terminal** (keep your Node server running in the other one)
- [ ] Run: `ngrok http 3000`
- [ ] Wait for it to connect (shows "online")
- [ ] **Copy the HTTPS URL** from the output
  - Example: `https://abc123def456.ngrok.io`
- [ ] Keep this terminal open (ngrok must keep running)

### Step 3: Configure GitHub Webhook
- [ ] Go to your GitHub repository
- [ ] Click Settings
- [ ] Click Webhooks (or /settings/hooks)
- [ ] Click "Add webhook"
- [ ] Fill in the form:
  - [ ] **Payload URL:** `https://your-ngrok-id.ngrok.io/api/webhook/github`
  - [ ] **Content type:** `application/json` (dropdown)
  - [ ] **Events:** Select "Pull requests" (uncheck others)
  - [ ] **Active:** Check the checkbox ✅
- [ ] Click "Add webhook"
- [ ] Verify: ✅ checkmark appears next to webhook URL

### Step 4: Test GitHub Webhook
- [ ] Stay on the webhook settings page
- [ ] Click on the webhook to see recent deliveries
- [ ] You should see at least one attempt (might be failed, that's ok)
- [ ] The endpoint received the test payload from GitHub

## 🧪 Test the Complete Workflow (5 minutes)

Now test that everything works end-to-end:

### Step 1: Create a Test Issue (Optional)
- [ ] Create a simple test issue in Jira
- [ ] Set status to "To Do"
- [ ] Title: Something like "Test: Simple bug fix"
- [ ] Description: "This is a test issue for automation"

### Step 2: Generate Solution
- [ ] Go back to http://localhost:3000
- [ ] Click "Fetch Issues"
- [ ] Select your test issue
- [ ] Click "Generate Solution"
- [ ] Wait for Groq AI to generate code (5-30 seconds)
- [ ] Solution displays in the UI:
  - [ ] Explanation text visible
  - [ ] Code blocks with syntax highlighting
  - [ ] File tabs if multi-file solution
  - [ ] GitHub PR link

### Step 3: Verify Jira Status Changed
- [ ] Check Jira board:
  - [ ] Issue moved from "To Do" to "In Progress" ✅
  - [ ] After generation, moved to "In Review" ✅

### Step 4: Review & Merge PR
- [ ] Click the GitHub PR link in the solution output
- [ ] Review the generated code
- [ ] Click "Merge pull request" on GitHub
- [ ] Click "Confirm merge"
- [ ] Close the PR (merge button)

### Step 5: Verify Automatic Jira Update
- [ ] Go back to Jira board
- [ ] **MOST IMPORTANT:** Issue should automatically move to "Done" ✅
- [ ] If it moved to "Done": **SUCCESS!** 🎉
- [ ] If it didn't:
  - [ ] Check GitHub webhook "Recent Deliveries" (should show ✅ success)
  - [ ] Check server logs for webhook processing messages
  - [ ] Verify PR title starts with `[ISSUE-KEY]`
  - [ ] See Troubleshooting section in WEBHOOK_SETUP_GUIDE.md

## 📊 Success Criteria

### Minimum Success (Without Webhook)
- [ ] Server starts without errors
- [ ] Web interface loads
- [ ] Issues fetch from Jira
- [ ] Solution generation works
- [ ] Code displays correctly
- [ ] PR is created on GitHub
- [ ] Jira updates to "In Review"

### Full Success (With Webhook) 🏆
- [ ] All of the above, PLUS:
- [ ] PR merge triggers webhook
- [ ] Jira automatically updates to "Done"
- [ ] No manual status updates needed
- [ ] Complete automation working!

## 🚨 Troubleshooting Quick Reference

### Problem: Server won't start
**Solution:**
- [ ] Verify Node.js is installed: `node --version`
- [ ] Install dependencies: `npm install`
- [ ] Check .env file exists with all credentials
- [ ] Try: `npm start` or `node server.js`

### Problem: Can't fetch issues from Jira
**Solution:**
- [ ] Check Jira API token in .env is valid
- [ ] Verify JIRA_BASE_URL is correct (include /rest/api/3)
- [ ] Check email address is correct
- [ ] Verify Jira user has API access
- [ ] Token expires after 90 days, regenerate if old

### Problem: Groq API returns errors
**Solution:**
- [ ] Verify GROQ_API_KEY in .env
- [ ] Check API key is active at https://console.groq.com
- [ ] Ensure account hasn't exceeded rate limits
- [ ] Test at: https://console.groq.com/playground

### Problem: GitHub PR not created
**Solution:**
- [ ] Check GITHUB_TOKEN in .env
- [ ] Verify token has "repo" permissions
- [ ] Check GITHUB_OWNER and GITHUB_REPO are correct
- [ ] Ensure repository exists and token user has access

### Problem: Webhook not working
**Solution:**
- [ ] Verify ngrok is running: `ngrok http 3000` (new terminal!)
- [ ] Check ngrok URL in GitHub webhook settings
- [ ] Go to GitHub webhook settings → Recent Deliveries
- [ ] Click a delivery to see request/response
- [ ] If ❌ error: Check the response code and message
- [ ] Verify PR title starts with `[ISSUE-KEY]` format
- [ ] Check server logs for webhook processing messages

### Problem: Issue not moving to "Done"
**Solution:**
- [ ] Check GitHub webhook shows ✅ successful delivery
- [ ] Verify PR title format: `[SCRUM-13] Description` (with brackets)
- [ ] Check server logs show webhook processing
- [ ] Verify Jira status names match exactly: "To Do", "In Progress", "In Review", "Done"
- [ ] Test webhook at: `http://localhost:3000/api/webhook/github/last`

## 📚 Documentation

If you need more help, check:
- **README_NEW.md** - Overview and features
- **WEBHOOK_SETUP_GUIDE.md** - Detailed setup instructions
- **WEBHOOK_QUICK_REFERENCE.md** - Quick command reference
- **WORKFLOW_DIAGRAMS.md** - Visual explanations
- **COMPLETE_DOCUMENTATION.md** - Full technical reference
- **STATUS_REPORT.md** - Current system status

## 🎯 Next Steps After Setup

1. **Test with more issues** - Try 2-3 different Jira issues
2. **Refine AI prompts** - Customize code generation if needed
3. **Deploy to production** - Use paid ngrok or cloud server for 24/7 automation
4. **Monitor and optimize** - Track automation success rates
5. **Integrate into workflow** - Use as daily development assistant

## 📞 Support Resources

- **Jira API:** https://developer.atlassian.com/cloud/jira/rest/v3
- **GitHub Webhooks:** https://docs.github.com/en/developers/webhooks-and-events/webhooks
- **Groq API:** https://console.groq.com/docs
- **ngrok:** https://ngrok.com/docs

## 💡 Pro Tips

✅ **Keep ngrok URL consistent:**
- Free ngrok generates new URL each restart
- Solution: Use paid ngrok for persistent URL
- Or: Update GitHub webhook URL each time ngrok restarts

✅ **Test with dummy issue first:**
- Create a test issue to verify everything works
- Don't test on real production issues initially

✅ **Monitor webhook deliveries:**
- Always check GitHub webhook "Recent Deliveries"
- Shows if webhook reached your server
- Displays actual error messages if there are problems

✅ **Check server logs:**
- Terminal output shows webhook processing
- Look for messages about issue transitions
- Helps debug any problems

✅ **Keep both terminals open:**
- One for Node.js server
- One for ngrok tunnel
- Both must run for webhooks to work

## ✨ Final Checklist - You're Done When:

- [ ] Server running on http://localhost:3000
- [ ] All services show ✅ Connected
- [ ] Can fetch issues from Jira
- [ ] Can generate solution (AI generates code)
- [ ] Solution creates GitHub PR
- [ ] PR title has `[ISSUE-KEY]` format
- [ ] Jira moves to "In Review" after generation
- [ ] ngrok is running in separate terminal
- [ ] GitHub webhook is configured with ngrok URL
- [ ] GitHub webhook shows ✅ recent deliveries
- [ ] Jira automatically moves to "Done" on PR merge

## 🎉 Success!

When all checkboxes are complete, you have:
- ✅ **Fully autonomous AI development assistant**
- ✅ **Automatic Jira status updates**
- ✅ **Zero manual steps from issue to "Done"**
- ✅ **Complete integration of Jira, AI, and GitHub**

Your system is now production-ready! 🚀

---

**Estimated Total Time:** 15-20 minutes
**Difficulty Level:** Easy 💚
**Current Status:** 95% Complete → 100% Complete ✅

Go forth and automate! 🤖
