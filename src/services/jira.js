const axios = require('axios');

class JiraService {
  constructor() {
    this.baseUrl = process.env.JIRA_BASE_URL;
    this.email = process.env.JIRA_USER_EMAIL;
    this.apiToken = process.env.JIRA_API_TOKEN;
    this.authHeader = Buffer.from(`${this.email}:${this.apiToken}`).toString('base64');
  }

  /**
   * Fetch all issues from Jira
   * @param {Object} options - Query options (maxResults, jql filter)
   * @returns {Promise<Array>} Array of Jira issues
   */
  async getIssues(options = {}) {
    try {
      const { maxResults = 50, jql = '' } = options;

      const response = await axios.post(
        `${this.baseUrl}/rest/api/3/search/jql`,
        {
          jql: jql || 'type = Bug OR type = Task ORDER BY created DESC',
          maxResults,
          fields: ['summary', 'description', 'status', 'priority', 'issuetype', 'created', 'updated']
        },
        {
          headers: {
            'Authorization': `Basic ${this.authHeader}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.issues.map(issue => ({
        id: issue.id,
        key: issue.key,
        summary: issue.fields.summary,
        description: issue.fields.description,
        status: issue.fields.status.name,
        priority: issue.fields.priority?.name || 'None',
        type: issue.fields.issuetype.name,
        created: issue.fields.created,
        updated: issue.fields.updated
      }));
    } catch (error) {
      console.error('Error fetching Jira issues:', error.response?.data || error.message);
      throw new Error(`Failed to fetch Jira issues: ${error.response?.data?.errorMessages || error.message}`);
    }
  }

  /**
   * Get a specific issue by key (e.g., PROJ-123)
   * @param {string} issueKey - The issue key
   * @returns {Promise<Object>} Issue details
   */
  async getIssue(issueKey) {
    try {
      const response = await axios.get(`${this.baseUrl}/rest/api/3/issue/${issueKey}`, {
        headers: {
          'Authorization': `Basic ${this.authHeader}`,
          'Accept': 'application/json'
        }
      });

      const issue = response.data;
      return {
        id: issue.id,
        key: issue.key,
        summary: issue.fields.summary,
        description: issue.fields.description,
        status: issue.fields.status.name,
        priority: issue.fields.priority?.name || 'None',
        type: issue.fields.issuetype.name,
        created: issue.fields.created,
        updated: issue.fields.updated
      };
    } catch (error) {
      console.error('Error fetching Jira issue:', error.response?.data || error.message);
      throw new Error(`Failed to fetch issue ${issueKey}: ${error.response?.data?.errorMessages || error.message}`);
    }
  }

  /**
   * Add a comment to a Jira issue
   * @param {string} issueKey - The issue key
   * @param {string} comment - Comment text
   * @returns {Promise<Object>} Comment response
   */
  async addComment(issueKey, comment) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}/comment`,
        {
          body: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: comment
                  }
                ]
              }
            ]
          }
        },
        {
          headers: {
            'Authorization': `Basic ${this.authHeader}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error adding comment to Jira:', error.response?.data || error.message);
      throw new Error(`Failed to add comment: ${error.message}`);
    }
  }

  /**
   * Update the status of a Jira issue
   * @param {string} issueKey - The issue key
   * @param {string} status - The new status (e.g., 'In Progress', 'In Review', 'Done')
   * @returns {Promise<Object>} Update response
   */
  async updateStatus(issueKey, status) {
    try {
      // First, get the issue to find available transitions
      const { data: issueData } = await axios.get(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}/transitions`,
        {
          headers: {
            'Authorization': `Basic ${this.authHeader}`,
            'Accept': 'application/json'
          }
        }
      );

      // Find the transition that matches the desired status
      const transition = issueData.transitions.find(t =>
        t.to.name.toLowerCase() === status.toLowerCase()
      );

      if (!transition) {
        throw new Error(`Status '${status}' not available for this issue`);
      }

      // Execute the transition
      const response = await axios.post(
        `${this.baseUrl}/rest/api/3/issue/${issueKey}/transitions`,
        {
          transition: {
            id: transition.id
          }
        },
        {
          headers: {
            'Authorization': `Basic ${this.authHeader}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        }
      );

      console.log(`Issue ${issueKey} transitioned to '${status}'`);
      return { success: true, status };
    } catch (error) {
      console.error('Error updating Jira status:', error.response?.data || error.message);
      throw new Error(`Failed to update status: ${error.message}`);
    }
  }
}

module.exports = new JiraService();
