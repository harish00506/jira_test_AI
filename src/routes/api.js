const express = require('express');
const jiraService = require('../services/jira');
const groqService = require('../services/groq');
const githubService = require('../services/github');

const router = express.Router();
let lastGithubWebhook = null;

/**
 * GET /api/jira/issues
 * Fetch Jira issues that are in "To Do" status only
 */
router.get('/jira/issues', async (req, res) => {
  try {
    const { maxResults } = req.query;
    // Only fetch issues in "To Do" status
    const jql = 'status = "To Do" ORDER BY created DESC';
    const issues = await jiraService.getIssues({ maxResults, jql });
    res.json({
      success: true,
      count: issues.length,
      issues
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/jira/issues/:issueKey
 * Fetch a specific Jira issue
 */
router.get('/jira/issues/:issueKey', async (req, res) => {
  try {
    const issue = await jiraService.getIssue(req.params.issueKey);
    res.json({
      success: true,
      issue
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/jira/status/:issueKey
 * Check the status of a specific issue
 */
router.get('/jira/status/:issueKey', async (req, res) => {
  try {
    const issue = await jiraService.getIssue(req.params.issueKey);
    res.json({
      success: true,
      issueKey: req.params.issueKey,
      status: issue.status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/webhook/github/last
 * Inspect the last GitHub webhook payload received
 */
router.get('/webhook/github/last', (req, res) => {
  if (!lastGithubWebhook) {
    return res.status(404).json({
      success: false,
      error: 'No webhook payload received yet'
    });
  }

  res.json({
    success: true,
    receivedAt: lastGithubWebhook.receivedAt,
    event: lastGithubWebhook.event,
    action: lastGithubWebhook.action,
    payload: lastGithubWebhook.payload
  });
});

/**
 * GET /api/jira/transitions/:issueKey
 * Get available status transitions for an issue
 */
router.get('/jira/transitions/:issueKey', async (req, res) => {
  try {
    const issueKey = req.params.issueKey;

    // Use axios directly to get transitions
    const axios = require('axios');
    const baseUrl = process.env.JIRA_BASE_URL;
    const email = process.env.JIRA_USER_EMAIL;
    const apiToken = process.env.JIRA_API_TOKEN;
    const authHeader = Buffer.from(`${email}:${apiToken}`).toString('base64');

    const response = await axios.get(
      `${baseUrl}/rest/api/3/issue/${issueKey}/transitions`,
      {
        headers: {
          'Authorization': `Basic ${authHeader}`,
          'Accept': 'application/json'
        }
      }
    );

    const transitions = response.data.transitions.map(t => ({
      id: t.id,
      name: t.name,
      to: t.to.name
    }));

    res.json({
      success: true,
      issueKey,
      availableTransitions: transitions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/solve
 * Generate AI solution and automatically commit to GitHub
 * Updates Jira: To Do → In Progress → In Review (after PR created)
 */
router.post('/solve', async (req, res) => {
  try {
    const { issueKey, includeRepoContext = true } = req.body;

    if (!issueKey) {
      return res.status(400).json({
        success: false,
        error: 'issueKey is required'
      });
    }

    // Step 1: Fetch the Jira issue
    console.log(`Fetching Jira issue: ${issueKey}`);
    const issue = await jiraService.getIssue(issueKey);

    // Verify issue is in "To Do" status
    if (issue.status !== 'To Do') {
      return res.status(400).json({
        success: false,
        error: `Issue ${issueKey} is not in "To Do" status. Current status: ${issue.status}`
      });
    }

    // Step 2: Update Jira status to "In Progress"
    try {
      console.log(`Updating ${issueKey} status to In Progress...`);
      await jiraService.updateStatus(issueKey, 'In Progress');
    } catch (error) {
      console.warn('Could not update Jira status:', error.message);
    }

    // Step 3: Fetch repository context
    let repoContext = null;
    if (includeRepoContext) {
      try {
        console.log('Fetching repository structure...');
        const structure = await githubService.getRepositoryStructure();
        repoContext = {
          structure: structure,
          framework: 'GitHub Repository'
        };
      } catch (error) {
        console.warn('Could not fetch repo context:', error.message);
      }
    }

    // Step 4: Generate AI solution
    console.log(`Generating AI solution for: ${issueKey}`);
    const solution = await groqService.generateSolution(issue, repoContext);

    // Step 4.5: Update Jira status to "In Review" after code is generated
    try {
      console.log(`Code generated! Updating ${issueKey} status to In Review...`);
      await jiraService.updateStatus(issueKey, 'In Review');
    } catch (error) {
      console.warn('Could not update Jira status to In Review:', error.message);
    }

    // Step 5: Automatically commit to GitHub (per-issue branch)
    const issueBranch = await githubService.ensureIssueBranch(issueKey);

    const enrichedSolution = {
      ...solution,
      issueKey: issueKey,
      issueSummary: issue.summary
    };

    console.log(`Auto-committing solution for ${issueKey} to GitHub...`);
    const githubResult = await githubService.commitSolution(enrichedSolution, issueBranch);

    // Step 6: Automatically create pull request
    let prResult = null;
    if (githubResult.success) {
      console.log(`Creating pull request for ${issueKey}...`);
      prResult = await githubService.createPullRequest(issueKey, issue.summary, issueBranch);

      // Keep status as "Review" or "In Review" (already set after code generation)
      // No additional status update needed after PR creation
    }

    res.json({
      success: true,
      issue: {
        key: issue.key,
        summary: issue.summary,
        type: issue.type,
        status: 'In Review'  // Updated status after code generation
      },
      solution: {
        content: solution.solution,
        explanation: solution.explanation,
        code: solution.code,
        codeLanguage: solution.codeLanguage,
        generatedAt: solution.generatedAt,
        model: solution.model,
        tokenUsage: solution.tokenUsage,
        isMultiFile: solution.isMultiFile,
        files: solution.files
      },
      github: {
        ...githubResult,
        pullRequest: prResult
      }
    });
  } catch (error) {
    console.error('Error in solve endpoint:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/webhook/github
 * Handle GitHub webhook events (PR merged, closed, etc.)
 */
router.post('/webhook/github', async (req, res) => {
  try {
    const event = req.headers['x-github-event'];
    const payload = req.body;

    lastGithubWebhook = {
      receivedAt: new Date().toISOString(),
      event,
      action: payload?.action,
      payload
    };

    console.log(`\n🔔 WEBHOOK RECEIVED from GitHub!`);
    console.log(`📌 Event Type: ${event}`);
    console.log(`📌 Action: ${payload.action}`);
    console.log(`⏰ Timestamp: ${new Date().toISOString()}`);

    // Handle pull request events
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

      // Extract issue key from PR title (format: [ISSUE-KEY] Title)
      const issueKeyMatch = prTitle.match(/\[([A-Z]+-\d+)\]/);

      if (issueKeyMatch) {
        const issueKey = issueKeyMatch[1];
        console.log(`✓ Found issue key: ${issueKey}`);

        // PR closed (merged or not)
        if (action === 'closed') {
          let mergedStatus = merged;

          // If payload doesn't clearly indicate merged, verify via GitHub API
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
              // Get current issue status - NEVER revert Done issues
              const issue = await jiraService.getIssue(issueKey);
              const currentStatus = issue.status;
              console.log(`   Current status: "${currentStatus}"`);

              // SAFETY CHECK: Never revert "Done" status back
              if (currentStatus.toLowerCase() === 'done') {
                console.log(`   🛡️ PROTECTED: Issue is Done, NOT reverting`);
                return res.status(200).json({ success: true, message: 'Webhook processed - Done issue protected' });
              }

              const normalizedStatus = currentStatus.toLowerCase();
              // Only revert to "To Do" if currently in "In Review" or "In Progress"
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
        }
        else {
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
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/setup/webhook
 * Display GitHub webhook setup instructions
 */
router.get('/setup/webhook', (req, res) => {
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
});

/**
 * Test endpoint to simulate PR closed without merge
 */
router.post('/webhook/github/test', async (req, res) => {
  try {
    const { issueKey } = req.body;

    if (!issueKey) {
      return res.status(400).json({
        success: false,
        error: 'issueKey required in body'
      });
    }

    console.log(`\n🧪 TEST: Simulating PR closed for ${issueKey}`);

    try {
      await jiraService.updateStatus(issueKey, 'To Do');
      console.log(`✅ TEST SUCCESS: ${issueKey} moved to To Do`);
      res.json({
        success: true,
        message: `${issueKey} status updated to To Do (test)`,
        issueKey,
        status: 'To Do'
      });
    } catch (error) {
      console.error(`❌ TEST FAILED: ${error.message}`);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/jira/update-status
 * Manual endpoint to update Jira issue status
 * Useful if webhook doesn't work
 */
router.post('/jira/update-status', async (req, res) => {
  try {
    const { issueKey, status } = req.body;

    if (!issueKey || !status) {
      return res.status(400).json({
        success: false,
        error: 'issueKey and status are required'
      });
    }

    console.log(`Manual status update: ${issueKey} → ${status}`);
    const result = await jiraService.updateStatus(issueKey, status);

    res.json({
      success: true,
      issueKey,
      newStatus: status,
      result
    });
  } catch (error) {
    console.error('Error updating Jira status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/jira/comment
 * Add AI solution as a comment to the Jira issue
 */
router.post('/jira/comment', async (req, res) => {
  try {
    const { issueKey, comment } = req.body;

    if (!issueKey || !comment) {
      return res.status(400).json({
        success: false,
        error: 'issueKey and comment are required'
      });
    }

    const result = await jiraService.addComment(issueKey, comment);
    res.json({
      success: true,
      result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/github/repo
 * Get GitHub repository information
 */
router.get('/github/repo', async (req, res) => {
  try {
    const repoInfo = await githubService.getRepoInfo();
    res.json({
      success: true,
      repository: repoInfo
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      jira: !!process.env.JIRA_API_TOKEN,
      groq: !!process.env.GROQ_API_KEY,
      github: !!process.env.GITHUB_TOKEN
    }
  });
});

module.exports = router;
