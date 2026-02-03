const jiraService = require('../services/jira');
const axios = require('axios');
const config = require('../config');

module.exports = {
  async getIssues(req, res) {
    try {
      const { maxResults } = req.query;
      const jql = 'status = "To Do" ORDER BY created DESC';
      const issues = await jiraService.getIssues({ maxResults, jql });
      res.json({ success: true, count: issues.length, issues });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  async getIssue(req, res) {
    try {
      const issue = await jiraService.getIssue(req.params.issueKey);
      res.json({ success: true, issue });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  async getStatus(req, res) {
    try {
      const issue = await jiraService.getIssue(req.params.issueKey);
      res.json({ success: true, issueKey: req.params.issueKey, status: issue.status });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  async getTransitions(req, res) {
    try {
      const issueKey = req.params.issueKey;
      const baseUrl = config.JIRA_BASE_URL;
      const email = config.JIRA_USER_EMAIL;
      const apiToken = config.JIRA_API_TOKEN;
      const authHeader = Buffer.from(`${email}:${apiToken}`).toString('base64');

      const response = await axios.get(
        `${baseUrl}/rest/api/3/issue/${issueKey}/transitions`,
        {
          headers: {
            Authorization: `Basic ${authHeader}`,
            Accept: 'application/json'
          }
        }
      );

      const transitions = response.data.transitions.map(t => ({ id: t.id, name: t.name, to: t.to.name }));

      res.json({ success: true, issueKey, availableTransitions: transitions });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  async updateStatus(req, res) {
    try {
      const { issueKey, status } = req.body;
      if (!issueKey || !status) {
        return res.status(400).json({ success: false, error: 'issueKey and status are required' });
      }
      console.log(`Manual status update: ${issueKey} → ${status}`);
      const result = await jiraService.updateStatus(issueKey, status);
      res.json({ success: true, issueKey, newStatus: status, result });
    } catch (error) {
      console.error('Error updating Jira status:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  async addComment(req, res) {
    try {
      const { issueKey, comment } = req.body;
      if (!issueKey || !comment) {
        return res.status(400).json({ success: false, error: 'issueKey and comment are required' });
      }
      const result = await jiraService.addComment(issueKey, comment);
      res.json({ success: true, result });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
};
