module.exports = {
  JIRA_BASE_URL: process.env.JIRA_BASE_URL || '',
  JIRA_USER_EMAIL: process.env.JIRA_USER_EMAIL || '',
  JIRA_API_TOKEN: process.env.JIRA_API_TOKEN || '',
  GROQ_MAX_TOKENS: parseInt(process.env.GROQ_MAX_TOKENS || '1024', 10),
  PORT: parseInt(process.env.PORT || '3000', 10)
};
