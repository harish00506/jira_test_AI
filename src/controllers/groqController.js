const jiraService = require('../services/jira');
const groqService = require('../services/groq');
const githubService = require('../services/github');

module.exports = {
  async solve(req, res) {
    try {
      const { issueKey, includeRepoContext = true } = req.body;

      if (!issueKey) {
        return res.status(400).json({ success: false, error: 'issueKey is required' });
      }

      // Step 1: Fetch the Jira issue
      console.log(`Fetching Jira issue: ${issueKey}`);
      const issue = await jiraService.getIssue(issueKey);

      // Verify issue is in "To Do" status
      if (issue.status !== 'To Do') {
        return res.status(400).json({ success: false, error: `Issue ${issueKey} is not in "To Do" status. Current status: ${issue.status}` });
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
          repoContext = { structure: structure, framework: 'GitHub Repository' };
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

      const enrichedSolution = { ...solution, issueKey: issueKey, issueSummary: issue.summary };

      console.log(`Auto-committing solution for ${issueKey} to GitHub...`);
      const githubResult = await githubService.commitSolution(enrichedSolution, issueBranch);

      // Step 6: Automatically create pull request
      let prResult = null;
      if (githubResult.success) {
        console.log(`Creating pull request for ${issueKey}...`);
        prResult = await githubService.createPullRequest(issueKey, issue.summary, issueBranch);
      }

      res.json({
        success: true,
        issue: { key: issue.key, summary: issue.summary, type: issue.type, status: 'In Review' },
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
        github: { ...githubResult, pullRequest: prResult }
      });
    } catch (error) {
      console.error('Error in solve endpoint:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
};
