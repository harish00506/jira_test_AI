const axios = require('axios');

class GroqService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY;
    this.model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
    this.temperature = parseFloat(process.env.GROQ_TEMPERATURE || '0');
    this.maxTokens = parseInt(process.env.GROQ_MAX_TOKENS || '1024');
    this.baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
  }

  /**
   * Generate a solution for a Jira issue using Groq AI
   * @param {Object} issue - Jira issue object
   * @param {Object} repoContext - Repository context (optional)
   * @returns {Promise<Object>} AI-generated solution
   */
  async generateSolution(issue, repoContext = null) {
    try {
      const prompt = this.buildPrompt(issue, repoContext);

      const response = await axios.post(
        this.baseUrl,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: `You are an expert software developer and code architect. Your task is to analyze Jira issues and generate COMPLETE, PRODUCTION-READY code fixes that ACTUALLY SOLVE the stated problem.

KEY REQUIREMENTS:
1. Analyze the issue and understand what needs to be fixed
2. Generate code that SOLVES the problem, not just explains it
3. If modifying existing code, provide the COMPLETE modified file with changes integrated
4. Code must be immediately usable - no placeholders or pseudo-code
5. Follow best practices and include error handling
6. If given repository context, understand the project structure and integrate fixes properly
7. Use the FILE: format for multiple files

Your response will be used to generate files and commits to GitHub, so ensure everything is complete and correct.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: this.temperature,
          max_tokens: this.maxTokens
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const solution = response.data.choices[0].message.content;
      const { code, files, explanation, codeLanguage, isMultiFile } = this.extractCodeFromSolution(solution);

      return {
        issueKey: issue.key,
        issueSummary: issue.summary,
        solution: solution,
        code: code,
        files: files,
        codeLanguage: codeLanguage,
        explanation: explanation,
        isMultiFile: isMultiFile,
        generatedAt: new Date().toISOString(),
        model: this.model,
        tokenUsage: response.data.usage
      };
    } catch (error) {
      console.error('Error generating solution with Groq:', error.response?.data || error.message);
      throw new Error(`Failed to generate AI solution: ${error.response?.data?.error?.message || error.message}`);
    }
  }

  /**
   * Build a detailed prompt for the AI based on the Jira issue
   * @param {Object} issue - Jira issue object
   * @param {Object} repoContext - Repository context (optional)
   * @returns {string} Formatted prompt
   */
  buildPrompt(issue, repoContext = null) {
    const descriptionText = this.extractTextFromDescription(issue.description);

    let repoContextSection = '';
    if (repoContext && repoContext.structure) {
      repoContextSection = `

**CURRENT PROJECT STRUCTURE:**
\`\`\`
${repoContext.structure}
\`\`\`

${repoContext.framework ? `**FRAMEWORK/TECH STACK:** ${repoContext.framework}` : ''}
`;
    }

    return `
Analyze and solve the following Jira issue. Your solution must ACTUALLY FIX the problem in the codebase.${repoContextSection}

**Issue Key:** ${issue.key}
**Type:** ${issue.type}
**Priority:** ${issue.priority}
**Status:** ${issue.status}

**Summary:** ${issue.summary}

**Description:**
${descriptionText || 'No description provided'}

**CRITICAL INSTRUCTIONS:**
1. UNDERSTAND THE PROBLEM: Read the issue carefully and identify exactly what needs to be fixed
2. ANALYZE THE PROJECT: If project structure is provided, understand how it's organized
3. GENERATE REAL FIXES: Create code that actually solves the problem
4. MODIFY EXISTING FILES: If the issue is about fixing existing code, provide the COMPLETE modified file with your changes integrated
5. FOLLOW PROJECT CONVENTIONS: Match the existing code style, patterns, and structure
6. BE COMPLETE: Include ALL necessary code - no placeholders, no pseudo-code
7. PRODUCTION READY: Code must be immediately usable with proper error handling and logging

**FORMAT:**

## PROBLEM ANALYSIS
[Understand and describe the actual problem, identify root cause]

## SOLUTION

For BUG FIX (modifying existing code):
FILE: path/to/existing/file.ext
\`\`\`[language]
[COMPLETE FILE WITH YOUR FIX INTEGRATED - Show the full file with changes]
\`\`\`

For NEW FEATURE or MULTIPLE FILES:
FILE: path/to/file1.ext
\`\`\`[language]
[COMPLETE FILE CONTENT]
\`\`\`
FILE: path/to/file2.ext
\`\`\`[language]
[COMPLETE FILE CONTENT]
\`\`\`

## IMPLEMENTATION NOTES
[Explain what was changed and why it solves the problem]

REMEMBER: Your code will be directly committed to the repository. Make sure it's production-ready!
`;
  }

  /**
   * Extract code and language from the AI solution
   * Handles both single files and multi-file projects
   * @param {string} solution - Full AI solution text
   * @returns {Object} {code, files, explanation, codeLanguage, isMultiFile}
   */
  extractCodeFromSolution(solution) {
    // Check for multi-file format: FILE: path/to/file.ext or ### FILE: path/to/file.ext
    const multiFileRegex = /(?:###\s*)?FILE:\s*(.+?)\s*\n```(\w+)?\s*\n([\s\S]*?)```/gi;
    const multiFileMatches = [...solution.matchAll(multiFileRegex)];

    let files = [];
    if (multiFileMatches.length > 0) {
      // Multi-file project
      multiFileMatches.forEach(match => {
        const filePath = match[1].trim();
        const language = match[2] || this.inferLanguageFromPath(filePath);
        const code = match[3].trim();

        files.push({
          path: filePath,
          language,
          code
        });
      });

      // Extract explanation (everything before first FILE:)
      const explanationMatch = solution.split(/(?:###\s*)?FILE:/i)[0];
      const explanation = this.cleanExplanation(explanationMatch);

      return {
        code: files[0]?.code || '',
        files: files,
        explanation,
        codeLanguage: files[0]?.language || 'javascript',
        isMultiFile: true
      };
    } else {
      // Single file - legacy format
      const singleFileRegex = /```(\w+)?\s*\n([\s\S]*?)```/;
      const match = solution.match(singleFileRegex);

      let code = '';
      let codeLanguage = 'javascript';

      if (match) {
        codeLanguage = match[1] || 'javascript';
        code = match[2].trim();
      }

      const explanationMatch = solution.split(/```[\s\S]*?```/)[0];
      const explanation = this.cleanExplanation(explanationMatch);

      return {
        code,
        files: [],
        explanation,
        codeLanguage,
        isMultiFile: false
      };
    }
  }

  /**
   * Clean explanation text by removing markdown headers and formatting
   * @param {string} text - Raw explanation text
   * @returns {string} Cleaned explanation
   */
  cleanExplanation(text) {
    if (!text) return '';

    return text
      .replace(/^##\s*PROBLEM ANALYSIS\s*$/gmi, 'Problem Analysis:')
      .replace(/^##\s*SOLUTION\s*$/gmi, 'Solution:')
      .replace(/^##\s*IMPLEMENTATION NOTES\s*$/gmi, 'Implementation Notes:')
      .replace(/^###\s*/gm, '')
      .trim();
  }

  /**
   * Infer programming language from file path
   * @param {string} filePath - Path to file
   * @returns {string} Language identifier
   */
  inferLanguageFromPath(filePath) {
    const ext = filePath.split('.').pop().toLowerCase();
    const languageMap = {
      'py': 'python',
      'js': 'javascript',
      'ts': 'typescript',
      'jsx': 'javascript',
      'tsx': 'typescript',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'cs': 'csharp',
      'php': 'php',
      'go': 'go',
      'rs': 'rust',
      'rb': 'ruby',
      'kt': 'kotlin',
      'swift': 'swift',
      'html': 'html',
      'css': 'css',
      'json': 'json',
      'yaml': 'yaml',
      'yml': 'yaml',
      'sql': 'sql',
      'sh': 'bash',
      'bash': 'bash',
      'md': 'markdown',
      'txt': 'text'
    };
    return languageMap[ext] || ext;
  }

  /**
   * Extract text from Jira's Atlassian Document Format (ADF)
   * @param {Object|string} description - Description in ADF format or plain text
   * @returns {string} Plain text description
   */
  extractTextFromDescription(description) {
    if (!description) return '';

    if (typeof description === 'string') {
      return description;
    }

    // Handle Atlassian Document Format (ADF)
    if (description.type === 'doc' && description.content) {
      let text = '';
      const extractContent = (content) => {
        content.forEach(node => {
          if (node.type === 'text') {
            text += node.text;
          } else if (node.content) {
            extractContent(node.content);
          }
          if (node.type === 'paragraph' || node.type === 'heading') {
            text += '\n';
          }
        });
      };
      extractContent(description.content);
      return text.trim();
    }

    return JSON.stringify(description);
  }
}

module.exports = new GroqService();
