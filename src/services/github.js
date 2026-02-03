const { Octokit } = require('@octokit/rest');

class GitHubService {
  constructor() {
    this.octokit = new Octokit({
      auth: process.env.GITHUB_TOKEN
    });
    this.owner = process.env.GITHUB_REPO_OWNER;
    this.repo = process.env.GITHUB_REPO_NAME;
    this.defaultBranch = process.env.GITHUB_DEFAULT_BRANCH || 'main';
    this.aiBranch = process.env.GITHUB_AI_BRANCH || 'ai';
  }

  /**
   * Build a per-issue branch name
   * @param {string} issueKey - Jira issue key
   * @returns {string} Branch name
   */
  getIssueBranchName(issueKey) {
    const normalized = String(issueKey || '').trim().toLowerCase();
    return normalized ? `ai/${normalized}` : this.aiBranch;
  }

  /**
   * Create or update a file in the repository with AI-generated solution
   * @param {Object} solution - AI-generated solution object
   * @returns {Promise<Object>} GitHub commit response
   */
  async commitSolution(solution, branchName) {
    try {
      const results = {
        success: true,
        files: [],
        isMultiFile: solution.isMultiFile || false,
        branch: branchName || this.aiBranch
      };

      const targetBranch = branchName || this.aiBranch;

      // If multi-file project
      if (solution.isMultiFile && solution.files && solution.files.length > 0) {
        console.log(`Committing multi-file project with ${solution.files.length} files...`);

        for (const file of solution.files) {
          // Use the file path directly (GitHub API creates directories automatically)
          const filePath = file.path;
          const message = `Add: ${file.path} for ${solution.issueSummary} (${solution.issueKey})`;

          try {
            const fileResult = await this.commitFile(
              filePath,
              file.code,
              message,
              targetBranch
            );

            results.files.push({
              type: 'code',
              fileName: file.path,
              fullPath: filePath,
              language: file.language,
              fileUrl: fileResult.fileUrl,
              commitUrl: fileResult.commitUrl
            });
          } catch (error) {
            console.error(`Error committing file ${file.path}:`, error.message);
            results.files.push({
              type: 'code',
              fileName: file.path,
              fullPath: filePath,
              error: error.message
            });
          }
        }
      } else {
        // Single file project
        const fileExtensions = {
          'python': 'py',
          'javascript': 'js',
          'typescript': 'ts',
          'java': 'java',
          'cpp': 'cpp',
          'c': 'c',
          'csharp': 'cs',
          'php': 'php',
          'go': 'go',
          'rust': 'rs',
          'ruby': 'rb',
          'kotlin': 'kt',
          'swift': 'swift',
          'html': 'html',
          'css': 'css',
          'json': 'json',
          'yaml': 'yaml',
          'sql': 'sql',
          'bash': 'sh'
        };

        const ext = fileExtensions[solution.codeLanguage?.toLowerCase()] || 'txt';

        // Commit the actual code file
        if (solution.code) {
          const codeFileName = `fixes/${solution.issueKey}.${ext}`;
          const codeMessage = `Fix: ${solution.issueSummary} (${solution.issueKey})`;

          const codeResult = await this.commitFile(
            codeFileName,
            solution.code,
            codeMessage,
            targetBranch
          );

          results.files.push({
            type: 'code',
            fileName: codeFileName,
            fileUrl: codeResult.fileUrl,
            commitUrl: codeResult.commitUrl
          });
        }
      }

      // Only commit explanation README for single-file projects
      // Multi-file projects should have their own README if needed
      if (!solution.isMultiFile) {
        const explanationFileName = `fixes/${solution.issueKey}_README.md`;
        const explanationMessage = `Documentation: ${solution.issueSummary} (${solution.issueKey})`;
        const explanationContent = this.formatExplanationAsMarkdown(solution);

        const explResult = await this.commitFile(
          explanationFileName,
          explanationContent,
          explanationMessage,
          targetBranch
        );

        results.files.push({
          type: 'documentation',
          fileName: `${solution.issueKey}_README.md`,
          fileUrl: explResult.fileUrl,
          commitUrl: explResult.commitUrl
        });
      }

      return results;
    } catch (error) {
      console.error('Error committing to GitHub:', error.message);
      throw new Error(`Failed to commit solution to GitHub: ${error.message}`);
    }
  }

  /**
   * Commit a single file to the repository
   * @param {string} filePath - Path in repository
   * @param {string} content - File content
   * @param {string} message - Commit message
   * @param {string} branch - Target branch
   * @returns {Promise<Object>} Commit details
   */
  async commitFile(filePath, content, message, branch) {
    // Check if file exists
    let sha = null;
    try {
      const { data } = await this.octokit.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path: filePath,
        ref: branch
      });
      sha = data.sha;
    } catch (error) {
      // File doesn't exist, will create new
      console.log(`Creating new file: ${filePath}`);
    }

    // Create or update file
    const response = await this.octokit.repos.createOrUpdateFileContents({
      owner: this.owner,
      repo: this.repo,
      path: filePath,
      message: message,
      content: Buffer.from(content).toString('base64'),
      branch: branch,
      ...(sha && { sha })
    });

    return {
      fileUrl: response.data.content.html_url,
      commitUrl: response.data.commit.html_url,
      sha: response.data.content.sha
    };
  }

  /**
   * Create a pull request from AI branch to main branch
   * @param {string} issueKey - Jira issue key
   * @param {string} title - PR title
   * @returns {Promise<Object>} Pull request details
   */
  async createPullRequest(issueKey, title, branchName) {
    try {
      const headBranch = branchName || this.aiBranch;
      const response = await this.octokit.pulls.create({
        owner: this.owner,
        repo: this.repo,
        title: `[${issueKey}] ${title}`,
        head: headBranch,
        base: this.defaultBranch,
        body: `AI-generated solution for Jira issue ${issueKey}\n\nAutomatically created by Jira-AI-GitHub Solver`
      });

      return {
        success: true,
        prUrl: response.data.html_url,
        prNumber: response.data.number,
        state: response.data.state
      };
    } catch (error) {
      console.error('Error creating pull request:', error.message);

      // If PR already exists, return error message
      if (error.status === 422) {
        return {
          success: false,
          error: 'Pull request already exists or no changes to commit'
        };
      }

      throw new Error(`Failed to create pull request: ${error.message}`);
    }
  }

  /**
   * Ensure the AI branch exists, create it if not
   * @returns {Promise<boolean>} Success status
   */
  async ensureAIBranch() {
    try {
      // Try to get the AI branch
      await this.octokit.repos.getBranch({
        owner: this.owner,
        repo: this.repo,
        branch: this.aiBranch
      });
      console.log(`Branch '${this.aiBranch}' already exists`);
      return true;
    } catch (error) {
      if (error.status === 404) {
        // Branch doesn't exist, create it from main
        console.log(`Creating branch '${this.aiBranch}' from '${this.defaultBranch}'`);

        // Get the latest commit SHA from main branch
        const { data: refData } = await this.octokit.git.getRef({
          owner: this.owner,
          repo: this.repo,
          ref: `heads/${this.defaultBranch}`
        });

        // Create new branch
        await this.octokit.git.createRef({
          owner: this.owner,
          repo: this.repo,
          ref: `refs/heads/${this.aiBranch}`,
          sha: refData.object.sha
        });

        console.log(`Branch '${this.aiBranch}' created successfully`);
        return true;
      }
      throw error;
    }
  }

  /**
   * Ensure the per-issue branch exists, create it if not
   * @param {string} issueKey - Jira issue key
   * @returns {Promise<string>} Branch name
   */
  async ensureIssueBranch(issueKey) {
    const branchName = this.getIssueBranchName(issueKey);

    try {
      await this.octokit.repos.getBranch({
        owner: this.owner,
        repo: this.repo,
        branch: branchName
      });
      console.log(`Branch '${branchName}' already exists`);
      return branchName;
    } catch (error) {
      if (error.status === 404) {
        console.log(`Creating branch '${branchName}' from '${this.defaultBranch}'`);

        const { data: refData } = await this.octokit.git.getRef({
          owner: this.owner,
          repo: this.repo,
          ref: `heads/${this.defaultBranch}`
        });

        await this.octokit.git.createRef({
          owner: this.owner,
          repo: this.repo,
          ref: `refs/heads/${branchName}`,
          sha: refData.object.sha
        });

        console.log(`Branch '${branchName}' created successfully`);
        return branchName;
      }
      throw error;
    }
  }

  /**
   * Format the AI solution as a markdown document
   * @param {Object} solution - AI solution object
   * @returns {string} Formatted markdown content
   */
  formatSolutionAsMarkdown(solution) {
    return `# Solution for ${solution.issueKey}

## Issue Summary
${solution.issueSummary}

## Problem Analysis
${solution.explanation}

## Generated Code
\`\`\`${solution.codeLanguage}
${solution.code}
\`\`\`

---

**Generated At:** ${solution.generatedAt}  
**AI Model:** ${solution.model}  
**Token Usage:** Prompt: ${solution.tokenUsage.prompt_tokens}, Completion: ${solution.tokenUsage.completion_tokens}, Total: ${solution.tokenUsage.total_tokens}
`;
  }

  /**
   * Format explanation as markdown
   * @param {Object} solution - AI solution object
   * @returns {string} Formatted markdown content
   */
  formatExplanationAsMarkdown(solution) {
    return `# Explanation for ${solution.issueKey}

## Issue
${solution.issueSummary}

## Full Solution

${solution.solution}

---

**Code Language:** ${solution.codeLanguage}  
**Generated At:** ${solution.generatedAt}  
**AI Model:** ${solution.model}  
**Tokens Used:** ${solution.tokenUsage.total_tokens}
`;
  }

  /**
   * Get repository information
   * @returns {Promise<Object>} Repository details
   */
  async getRepoInfo() {
    try {
      const { data } = await this.octokit.repos.get({
        owner: this.owner,
        repo: this.repo
      });

      return {
        name: data.name,
        fullName: data.full_name,
        url: data.html_url,
        defaultBranch: data.default_branch,
        private: data.private
      };
    } catch (error) {
      console.error('Error fetching repo info:', error.message);
      throw new Error(`Failed to fetch repository info: ${error.message}`);
    }
  }

  /**
   * Get a pull request by number
   * @param {number} prNumber - Pull request number
   * @returns {Promise<Object>} Pull request details
   */
  async getPullRequest(prNumber) {
    try {
      const { data } = await this.octokit.pulls.get({
        owner: this.owner,
        repo: this.repo,
        pull_number: prNumber
      });

      return {
        number: data.number,
        title: data.title,
        merged: data.merged,
        state: data.state,
        htmlUrl: data.html_url
      };
    } catch (error) {
      console.error('Error fetching pull request:', error.message);
      throw new Error(`Failed to fetch pull request: ${error.message}`);
    }
  }

  /**
   * Get the directory structure of the repository with key files
   * @returns {Promise<string>} Formatted directory tree with file sizes
   */
  async getRepositoryStructure(path = '', depth = 0, maxDepth = 3) {
    if (depth > maxDepth) return '';

    try {
      const { data } = await this.octokit.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path: path,
        ref: this.defaultBranch
      });

      let structure = '';
      if (Array.isArray(data)) {
        // Filter out common ignored folders
        const items = data.filter(item =>
          !['node_modules', '.git', 'dist', 'build', '.next', 'coverage', '__pycache__'].includes(item.name)
        ).sort((a, b) => {
          if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
          return a.name.localeCompare(b.name);
        }).slice(0, 30); // Limit to first 30 items per directory

        for (const item of items) {
          const indent = '  '.repeat(depth);
          const icon = item.type === 'dir' ? '📁' : '📄';
          structure += `${indent}${icon} ${item.name}`;

          // Show file size for files
          if (item.type === 'file' && item.size) {
            structure += ` (${this.formatFileSize(item.size)})`;
          }
          structure += '\n';

          if (item.type === 'dir' && depth < maxDepth) {
            structure += await this.getRepositoryStructure(item.path, depth + 1, maxDepth);
          }
        }
      }
      return structure;
    } catch (error) {
      console.error('Error fetching repo structure:', error.message);
      return '(Unable to fetch structure)';
    }
  }

  /**
   * Format file size for display
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted size
   */
  formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  }

  /**
   * Get content of a specific file from the repository
   * @param {string} filePath - Path to the file
   * @returns {Promise<string>} File content
   */
  async getFileContent(filePath) {
    try {
      const { data } = await this.octokit.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path: filePath,
        ref: this.defaultBranch
      });

      if (typeof data.content === 'string') {
        return Buffer.from(data.content, 'base64').toString('utf8');
      }
      return '';
    } catch (error) {
      console.error(`Error fetching file ${filePath}:`, error.message);
      return '';
    }
  }
}

module.exports = new GitHubService();
