# Jira AI Problem Solver

A web application that integrates Jira API, Groq AI, and GitHub API to automatically fetch issues, generate AI-powered solutions, and push them to GitHub.

## Features

- 📋 **Fetch Jira Issues** - Retrieve issues from your Atlassian Jira instance
- 🤖 **AI-Powered Solutions** - Generate comprehensive solutions using Groq AI (GPT-OSS-120B)
- 📦 **GitHub Integration** - Automatically commit solutions to your GitHub repository
- 🔄 **Pull Request Creation** - Optionally create PRs for AI-generated solutions
- 🎨 **Clean Web Interface** - User-friendly UI to manage the entire workflow

## Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **APIs**: 
  - Jira REST API v3
  - Groq AI API
  - GitHub REST API (Octokit)

## Installation

1. **Clone or navigate to the project directory**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   The `.env` file has been created with your credentials. Verify all values are correct:
   - Jira Base URL, API Token, User Email
   - GitHub Token, Repository details
   - Groq API Key and model configuration

4. **Start the server**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

5. **Open the application**
   
   Navigate to: `http://localhost:3000`

## Usage

1. **Check Service Status** - Verify all three services (Jira, Groq, GitHub) are connected
2. **Fetch Issues** - Click "Fetch Issues" to load Jira issues
3. **Select Issue** - Click on any issue to select it
4. **Configure Options** - Choose whether to push to GitHub and/or create a PR
5. **Generate Solution** - Click "Generate AI Solution" to process
6. **View Results** - See the AI-generated solution and GitHub links

## API Endpoints

- `GET /api/health` - Health check for all services
- `GET /api/jira/issues` - Fetch all Jira issues
- `GET /api/jira/issues/:issueKey` - Get specific issue
- `POST /api/solve` - Generate AI solution and push to GitHub
- `POST /api/jira/comment` - Add comment to Jira issue
- `GET /api/github/repo` - Get repository information

## Project Structure

```
/
├── server.js                 # Express server entry point
├── .env                      # Environment variables (credentials)
├── .gitignore               # Git ignore rules
├── package.json             # Dependencies and scripts
├── src/
│   ├── services/
│   │   ├── jira.js          # Jira API integration
│   │   ├── groq.js          # Groq AI integration
│   │   └── github.js        # GitHub API integration
│   └── routes/
│       └── api.js           # API route handlers
└── public/
    ├── index.html           # Main web interface
    ├── style.css            # Styling
    └── app.js               # Frontend logic
```

## Configuration

### Jira
- Base URL: `https://harish00506.atlassian.net`
- Requires API token and user email

### Groq AI
- Model: `openai/gpt-oss-120b`
- Temperature: 0 (deterministic responses)
- Max Tokens: 1024

### GitHub
- Repository: `harish00506/test_AI_Jira`
- Main Branch: `main`
- AI Solutions Branch: `ai`

## Security Notes

⚠️ **Important**: Never commit the `.env` file to version control. It contains sensitive API credentials.

## Troubleshooting

- **Service shows disconnected**: Verify API credentials in `.env`
- **Can't fetch issues**: Check Jira API token and base URL
- **GitHub commit fails**: Ensure GitHub token has repo permissions and 'ai' branch exists
- **AI generation fails**: Verify Groq API key and model name

## License

ISC
