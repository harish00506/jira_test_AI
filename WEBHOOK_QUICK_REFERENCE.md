# ⚡ Quick Reference: GitHub Webhook Setup

## One Command to Expose Your Server
```bash
ngrok http 3000
# Copy the HTTPS URL from output
```

## GitHub Webhook Configuration
- **URL:** `https://<your-ngrok-id>.ngrok.io/api/webhook/github`
- **Content type:** `application/json`
- **Events:** Pull requests
- **Active:** ✅ Checked

## PR Title Format (REQUIRED)
```
[ISSUE-KEY] Your description here
```

## Verification Checklist
- [ ] ngrok running and showing forwarding URL
- [ ] GitHub webhook added with correct ngrok URL
- [ ] PR title format: `[ISSUE-KEY] Description`
- [ ] GitHub webhook shows ✅ deliveries (not ❌)
- [ ] Server shows "✅ [Webhook] PR merged" in logs

## What Happens When Everything Works
1. You generate a solution → Issue moves to "In Progress"
2. AI code commits and creates PR → Issue moves to "In Review"
3. You merge the PR in GitHub → **Webhook notifies your server**
4. Server transitions issue to "Done" → **Jira updates automatically**
5. No manual steps needed! ✅

## Common Issues

### Webhook returns 404
- ngrok URL is incorrect
- Server isn't running
- Webhook URL has typo

### PR doesn't move to Done
- PR title missing `[ISSUE-KEY]`
- Webhook URL not updated after ngrok restart
- GitHub webhook showing ❌ failed delivery

### ngrok URL changes after restart
- Free ngrok generates new URL each restart
- Update GitHub webhook with new URL
- Use paid ngrok for persistent URLs

## Test It Now
1. Create a test issue in Jira (set to "To Do")
2. Generate solution in your app
3. Merge the created PR
4. Check if Jira issue moves to "Done"
5. If not, check GitHub webhook "Recent Deliveries"

## Success Indicator
When you see this in server logs:
```
✅ [Webhook] PR merged: ai/SCRUM-13
🔎 Verified merged status via API
📝 Transitioning SCRUM-13 to Done
✅ Status updated successfully
```

Then your automation is working! 🚀
