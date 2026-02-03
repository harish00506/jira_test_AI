const githubService = require('../services/github');
const jiraService = require('../services/jira');
let lastGithubWebhook = null;

module.exports = {
  getLast(req, res) {
    if (!lastGithubWebhook) {
      return res.status(404).json({ success: false, error: 'No webhook payload received yet' });
    }

    res.json({ success: true, receivedAt: lastGithubWebhook.receivedAt, event: lastGithubWebhook.event, action: lastGithubWebhook.action, payload: lastGithubWebhook.payload });
  },

  async githubWebhook(req, res) {
    try {
      const event = req.headers['x-github-event'];
      const payload = req.body;

      lastGithubWebhook = { receivedAt: new Date().toISOString(), event, action: payload?.action, payload };

      console.log(`\n🔔 WEBHOOK RECEIVED from GitHub!`);
      console.log(`📌 Event Type: ${event}`);
      console.log(`📌 Action: ${payload.action}`);
      console.log(`⏰ Timestamp: ${new Date().toISOString()}`);

      if (event === 'pull_request') {
        const action = payload.action;
        const pr = payload.pull_request;
        const prTitle = pr.title;
        const merged = pr.merged;
        const prNumber = pr.number;
        const prUrl = pr.html_url;

        console.log(`\n📋 PR Details:`);
        console.log(`  - Number: #${prNumber}`);
        console.log(`  - Title: ${prTitle}`);
        console.log(`  - Action: ${action}`);
        console.log(`  - Merged: ${merged}`);
        console.log(`  - URL: ${prUrl}`);

        const issueKeyMatch = prTitle.match(/\[([A-Z]+-\d+)\]/);

        if (issueKeyMatch) {
          const issueKey = issueKeyMatch[1];
          console.log(`✓ Found issue key: ${issueKey}`);

          if (action === 'closed') {
            let mergedStatus = merged;

            if (mergedStatus !== true && typeof prNumber === 'number') {
              try {
                const prDetails = await githubService.getPullRequest(prNumber);
                mergedStatus = prDetails.merged;
                console.log(`   🔎 Verified merged status via API: ${mergedStatus}`);
              } catch (error) {
                console.warn(`   ⚠️ Could not verify merge status: ${error.message}`);
              }
            }

            if (mergedStatus === true) {
              console.log(`\n✅ PR MERGED (closed) - Updating ${issueKey} to "Done"`);
              try {
                const issue = await jiraService.getIssue(issueKey);
                const currentStatus = issue.status;
                if (currentStatus.toLowerCase() === 'done') {
                  console.log(`   🛡️ Already Done - no update needed`);
                } else {
                  await jiraService.updateStatus(issueKey, 'Done');
                  console.log(`✅ SUCCESS: ${issueKey} → Done`);
                }
              } catch (error) {
                console.error(`❌ Failed:`, error.message);
              }
            } else {
              console.log(`\n❌ PR CLOSED (not merged) - Checking current status...`);
              try {
                const issue = await jiraService.getIssue(issueKey);
                const currentStatus = issue.status;
                console.log(`   Current status: "${currentStatus}"`);

                if (currentStatus.toLowerCase() === 'done') {
                  console.log(`   🛡️ PROTECTED: Issue is Done, NOT reverting`);
                  return res.status(200).json({ success: true, message: 'Webhook processed - Done issue protected' });
                }

                const normalizedStatus = currentStatus.toLowerCase();
                if (normalizedStatus === 'in review' || normalizedStatus === 'in progress') {
                  console.log(`   ✓ Reverting ${issueKey} to "To Do"`);
                  await jiraService.updateStatus(issueKey, 'To Do');
                  console.log(`✅ SUCCESS: ${issueKey} → To Do`);
                } else {
                  console.log(`   ⏭️ NOT reverting - status is "${currentStatus}"`);
                }
              } catch (error) {
                console.error(`❌ Failed to check/revert status:`, error.message);
              }
            }
          } else {
            console.log(`⏭️  Action '${action}' with merged=${merged} - No status change`);
          }
        } else {
          console.log(`\n⚠️ ERROR: No issue key found in PR title format [ISSUE-KEY]`);
          console.log(`   Expected format: [SCRUM-7] My PR Title`);
          console.log(`   Actual title: ${prTitle}`);
        }
      } else {
        console.log(`⚠️ Event type '${event}' - Not a pull_request event`);
      }

      res.status(200).json({ success: true, message: 'Webhook received and processed' });
    } catch (error) {
      console.error('❌ Error handling GitHub webhook:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  async testWebhook(req, res) {
    try {
      const { issueKey } = req.body;

      if (!issueKey) {
        return res.status(400).json({ success: false, error: 'issueKey required in body' });
      }

      console.log(`\n🧪 TEST: Simulating PR closed for ${issueKey}`);

      try {
        await jiraService.updateStatus(issueKey, 'To Do');
        console.log(`✅ TEST SUCCESS: ${issueKey} moved to To Do`);
        res.json({ success: true, message: `${issueKey} status updated to To Do (test)`, issueKey, status: 'To Do' });
      } catch (error) {
        console.error(`❌ TEST FAILED: ${error.message}`);
        res.status(500).json({ success: false, error: error.message });
      }
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  getSetupInstructions(req, res) {
    const instructions = `
# GitHub Webhook Setup Instructions

## Why the Status Isn't Updating?
Your PR status isn't reverting to "To Do" because GitHub webhook is not configured.

## How to Setup GitHub Webhook

1. Go to your GitHub repository
2. Click Settings → Webhooks → Add webhook
3. Fill in the webhook form:
   - **Payload URL**: https://your-domain.com/api/webhook/github
   - **Content type**: application/json
   - **Events**: Select "Pull requests" only
   - **Active**: ✓ (checked)

4. Click "Add webhook"

## How to Find Your Public URL
Since you're running locally on localhost:3000, you need to expose it:

Option A: Use ngrok (Free)
- Download ngrok: https://ngrok.com/download
- Run: ngrok http 3000
- Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
- Use this in GitHub webhook as: https://abc123.ngrok.io/api/webhook/github

Option B: Deploy to Server
- Deploy your app to a public server (Heroku, AWS, Azure, etc.)
- Use that domain in webhook

## PR Title Format
Make sure your PR titles start with [ISSUE-KEY]:
- ✅ [SCRUM-7] Fix login bug
- ✅ [SCRUM-42] Add new feature
- ❌ SCRUM-7 Fix login bug (missing brackets)

## Webhook Workflow
1. Close PR without merging → Issue moves to "To Do"
2. Merge PR → Issue moves to "Done"
3. Check server logs to see webhook events

## Test Endpoint (No Webhook Needed)
POST /api/webhook/github/test?issueKey=SCRUM-7
- Use this to test status updates manually
  `;

    res.type('text/plain').send(instructions);
  },

  async getRepoInfo(req, res) {
    try {
      const repoInfo = await githubService.getRepoInfo();
      res.json({ success: true, repository: repoInfo });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
};
