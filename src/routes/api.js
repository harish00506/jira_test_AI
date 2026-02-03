const express = require('express');
const jiraService = require('../services/jira');
const groqService = require('../services/groq');
const githubService = require('../services/github');

const jiraController = require('../controllers/jiraController');
const groqController = require('../controllers/groqController');
const githubController = require('../controllers/githubController');

const router = express.Router();
let lastGithubWebhook = null;

/**
 * GET /api/jira/issues
 * Fetch Jira issues that are in "To Do" status only
 */
router.get('/jira/issues', jiraController.getIssues);

/**
 * GET /api/jira/issues/:issueKey
 * Fetch a specific Jira issue
 */
router.get('/jira/issues/:issueKey', jiraController.getIssue);

/**
 * GET /api/jira/status/:issueKey
 * Check the status of a specific issue
 */
router.get('/jira/status/:issueKey', jiraController.getStatus);

/**
 * GET /api/webhook/github/last
 * Inspect the last GitHub webhook payload received
 */
router.get('/webhook/github/last', githubController.getLast);

/**
 * GET /api/jira/transitions/:issueKey
 * Get available status transitions for an issue
 */
router.get('/jira/transitions/:issueKey', jiraController.getTransitions);

/**
 * POST /api/solve
 * Generate AI solution and automatically commit to GitHub
 * Updates Jira: To Do → In Progress → In Review (after PR created)
 */
router.post('/solve', groqController.solve);

/**
 * POST /api/webhook/github
 * Handle GitHub webhook events (PR merged, closed, etc.)
 */
router.post('/webhook/github', githubController.githubWebhook);

/**
 * GET /api/setup/webhook
 * Display GitHub webhook setup instructions
 */
router.get('/setup/webhook', githubController.getSetupInstructions);



/**
 * Test endpoint to simulate PR closed without merge
 */
router.post('/webhook/github/test', githubController.testWebhook);

/**
 * POST /api/jira/update-status
 * Manual endpoint to update Jira issue status
 * Useful if webhook doesn't work
 */
router.post('/jira/update-status', jiraController.updateStatus);

/**
 * POST /api/jira/comment
 * Add AI solution as a comment to the Jira issue
 */
router.post('/jira/comment', jiraController.addComment);

/**
 * GET /api/github/repo
 * Get GitHub repository information
 */
router.get('/github/repo', githubController.getRepoInfo);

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
