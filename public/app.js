// API Base URL
const API_BASE = '/api';

// State
let selectedIssue = null;
let allIssues = [];

// DOM Elements
const fetchIssuesBtn = document.getElementById('fetchIssuesBtn');
const issuesContainer = document.getElementById('issuesContainer');
const issuesList = document.getElementById('issuesList');
const selectedIssueSection = document.getElementById('selectedIssueSection');
const selectedIssueDetails = document.getElementById('selectedIssueDetails');
const generateSolutionBtn = document.getElementById('generateSolutionBtn');
const solutionSection = document.getElementById('solutionSection');
const solutionLoading = document.getElementById('solutionLoading');
const solutionResult = document.getElementById('solutionResult');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkHealth();
    checkWebhookStatus();
    setupEventListeners();
});

// Check if webhook has received any payloads
async function checkWebhookStatus() {
    try {
        const response = await fetch(`${API_BASE}/webhook/github/last`);
        if (response.ok) {
            // Webhook has received at least one payload, hide the setup banner
            const banner = document.getElementById('webhookSetupBanner');
            if (banner) {
                banner.classList.add('hidden');
            }
        }
    } catch (error) {
        console.log('Webhook status check: Banner will be shown');
    }
}

// Check API health
async function checkHealth() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const data = await response.json();

        updateStatus('jira-status', data.services.jira);
        updateStatus('groq-status', data.services.groq);
        updateStatus('github-status', data.services.github);
    } catch (error) {
        console.error('Health check failed:', error);
        updateStatus('jira-status', false);
        updateStatus('groq-status', false);
        updateStatus('github-status', false);
    }
}

function updateStatus(elementId, connected) {
    const element = document.getElementById(elementId);
    if (connected) {
        element.textContent = '✅ Connected';
        element.className = 'status connected';
    } else {
        element.textContent = '❌ Disconnected';
        element.className = 'status disconnected';
    }
}

// Setup event listeners
function setupEventListeners() {
    fetchIssuesBtn.addEventListener('click', fetchIssues);
    generateSolutionBtn.addEventListener('click', generateSolution);
}

// Fetch Jira issues
async function fetchIssues() {
    const maxResults = document.getElementById('maxResults').value;

    fetchIssuesBtn.disabled = true;
    fetchIssuesBtn.textContent = 'Fetching...';
    issuesList.innerHTML = '<p>Loading issues...</p>';
    issuesContainer.classList.remove('hidden');

    try {
        const response = await fetch(`${API_BASE}/jira/issues?maxResults=${maxResults}`);
        const data = await response.json();

        if (data.success) {
            allIssues = data.issues;
            displayIssues(data.issues);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        issuesList.innerHTML = `<p style="color: var(--danger-color);">Error: ${error.message}</p>`;
    } finally {
        fetchIssuesBtn.disabled = false;
        fetchIssuesBtn.textContent = 'Fetch Issues';
    }
}

// Display issues list
function displayIssues(issues) {
    if (issues.length === 0) {
        issuesList.innerHTML = '<p>No "To Do" issues found.</p>';
        return;
    }

    issuesList.innerHTML = issues.map(issue => `
        <div class="issue-item" data-issue-key="${issue.key}">
            <div>
                <span class="issue-key">${issue.key}</span>
                <span class="issue-type ${issue.type}">${issue.type}</span>
                <span class="badge" style="background: #DFE1E6; color: #172B4D; font-size: 0.85rem;">${issue.status}</span>
            </div>
            <div class="issue-summary">${issue.summary}</div>
        </div>
    `).join('');

    // Add click handlers
    document.querySelectorAll('.issue-item').forEach(item => {
        item.addEventListener('click', () => selectIssue(item.dataset.issueKey));
    });
}

// Select an issue
function selectIssue(issueKey) {
    selectedIssue = allIssues.find(issue => issue.key === issueKey);

    // Update UI
    document.querySelectorAll('.issue-item').forEach(item => {
        item.classList.remove('selected');
    });
    document.querySelector(`[data-issue-key="${issueKey}"]`).classList.add('selected');

    // Show issue details
    const descText = extractDescription(selectedIssue.description);
    selectedIssueDetails.innerHTML = `
        <h3><span class="issue-key">${selectedIssue.key}</span> ${selectedIssue.summary}</h3>
        <p><strong>Type:</strong> ${selectedIssue.type} | <strong>Status:</strong> ${selectedIssue.status} | <strong>Priority:</strong> ${selectedIssue.priority}</p>
        <p><strong>Description:</strong></p>
        <div style="background: white; padding: 10px; border-radius: 4px; margin-top: 10px;">
            ${descText || '<em>No description</em>'}
        </div>
    `;

    selectedIssueSection.classList.remove('hidden');
    solutionSection.classList.add('hidden');

    // Scroll to section
    selectedIssueSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Extract description text
function extractDescription(description) {
    if (!description) return '';
    if (typeof description === 'string') return description;

    // Handle ADF format
    if (description.type === 'doc' && description.content) {
        let text = '';
        const extract = (content) => {
            content.forEach(node => {
                if (node.type === 'text') {
                    text += node.text;
                } else if (node.content) {
                    extract(node.content);
                }
                if (node.type === 'paragraph') {
                    text += '<br>';
                }
            });
        };
        extract(description.content);
        return text;
    }

    return JSON.stringify(description);
}

// Generate AI solution and auto-commit
async function generateSolution() {
    if (!selectedIssue) {
        alert('Please select an issue first');
        return;
    }

    generateSolutionBtn.disabled = true;
    generateSolutionBtn.textContent = '⏳ Processing...';

    solutionSection.classList.remove('hidden');
    solutionLoading.classList.remove('hidden');
    solutionResult.classList.add('hidden');

    solutionSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    try {
        const response = await fetch(`${API_BASE}/solve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                issueKey: selectedIssue.key
            })
        });

        const data = await response.json();

        if (data.success) {
            displaySolution(data);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        solutionLoading.classList.add('hidden');
        solutionResult.innerHTML = `<p style="color: var(--danger-color);"><strong>Error:</strong> ${error.message}</p>`;
        solutionResult.classList.remove('hidden');
    } finally {
        generateSolutionBtn.disabled = false;
        generateSolutionBtn.textContent = '🚀 Generate AI Solution';
    }
}

// Display solution
function displaySolution(data) {
    solutionLoading.classList.add('hidden');

    document.getElementById('solutionIssueKey').textContent = data.issue.key;
    document.getElementById('solutionTimestamp').textContent = new Date(data.solution.generatedAt).toLocaleString();

    let solutionHTML = `
        <div class="solution-explanation">
            <h4>📝 Explanation</h4>
            <div class="content-block">${renderAiText(data.solution.explanation)}</div>
        </div>
    `;

    // If multi-file project
    if (data.solution.isMultiFile && data.solution.files && data.solution.files.length > 0) {
        solutionHTML += `
            <div class="multi-file-project">
                <h4>📦 Multi-File Project (${data.solution.files.length} files)</h4>
                <div class="file-tabs">
        `;

        data.solution.files.forEach((file, index) => {
            const activeClass = index === 0 ? 'active' : '';
            const displayName = file.path || file.fileName;
            solutionHTML += `<button class="file-tab ${activeClass}" data-file-index="${index}" onclick="switchFileTab(event)">${displayName}</button>`;
        });

        solutionHTML += `</div>
            <div class="file-contents">`;

        data.solution.files.forEach((file, index) => {
            const activeDisplay = index === 0 ? 'block' : 'none';
            const displayName = file.path || file.fileName;
            solutionHTML += `
                <div class="file-content" id="file-${index}" style="display: ${activeDisplay}">
                    <div class="file-header">
                        <p class="file-name">${displayName}</p>
                        <span class="file-lang">${file.language}</span>
                    </div>
                    <pre class="code-block"><code>${escapeHtml(file.code)}</code></pre>
                    <button class="btn btn-small" data-file-index="${index}" onclick="copyFileToClipboard(event)">📋 Copy File</button>
                </div>
            `;
        });

        solutionHTML += `</div></div>`;
    } else {
        // Single file
        solutionHTML += `
            <div class="solution-code-section">
                <h4>💻 Generated Code (${data.solution.codeLanguage})</h4>
                <pre class="code-block"><code>${escapeHtml(data.solution.code)}</code></pre>
                <button class="btn btn-small" id="copyCodeBtn">📋 Copy Code</button>
            </div>
        `;
    }

    solutionHTML += `
        <div class="full-solution">
            <h4>📖 Full Solution Details</h4>
            <div class="content-block">${renderAiText(data.solution.content)}</div>
        </div>
    `;

    document.getElementById('solutionContent').innerHTML = solutionHTML;

    // Add copy button event listener for single file
    if (!data.solution.isMultiFile) {
        const copyBtn = document.getElementById('copyCodeBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const code = copyBtn.previousElementSibling.querySelector('code').textContent;
                navigator.clipboard.writeText(code).then(() => {
                    const originalText = copyBtn.textContent;
                    copyBtn.textContent = '✅ Copied!';
                    setTimeout(() => {
                        copyBtn.textContent = originalText;
                    }, 2000);
                });
            });
        }
    }

    document.getElementById('solutionModel').textContent = data.solution.model;
    document.getElementById('solutionTokens').textContent =
        `${data.solution.tokenUsage.total_tokens} (prompt: ${data.solution.tokenUsage.prompt_tokens}, completion: ${data.solution.tokenUsage.completion_tokens})`;

    // Display GitHub results (auto-committed)
    const githubResult = document.getElementById('githubResult');
    if (data.github && data.github.success) {
        let githubHTML = `<p>✅ Solution automatically committed to GitHub</p><div class="github-files">`;

        if (data.github.files && data.github.files.length > 0) {
            data.github.files.forEach(file => {
                if (file.error) {
                    githubHTML += `
                        <div class="github-file error">
                            <p>❌ <strong>${file.fileName}:</strong> ${file.error}</p>
                        </div>
                    `;
                } else {
                    const fileType = file.type === 'code' ? '📄 Code' : '📚 Doc';
                    const fileName = file.fileName || 'Unknown';
                    const fileUrl = file.fileUrl || '#';
                    const commitUrl = file.commitUrl || '#';

                    githubHTML += `
                        <div class="github-file">
                            <p><strong>${fileType}:</strong> <a href="${fileUrl}" target="_blank" rel="noopener noreferrer">${fileName}</a></p>
                            <p><small><a href="${commitUrl}" target="_blank" rel="noopener noreferrer">View Commit</a></small></p>
                        </div>
                    `;
                }
            });
        }

        if (data.github.pullRequest) {
            githubHTML += `
                <div class="github-file">
                    <p>🔗 <strong>Pull Request:</strong> <a href="${data.github.pullRequest.prUrl}" target="_blank" rel="noopener noreferrer">#${data.github.pullRequest.prNumber}</a></p>
                    <p><small>Status: In Review - Merge to mark as Done, Close to revert to To Do</small></p>
                </div>
            `;
        }

        githubHTML += `</div>`;

        document.getElementById('githubLinks').innerHTML = githubHTML;
        githubResult.classList.remove('hidden');
    } else if (data.github && !data.github.success) {
        document.getElementById('githubLinks').innerHTML = `<p style="color: var(--danger-color);">❌ Failed to commit to GitHub: ${data.github.error || 'Unknown error'}</p>`;
        githubResult.classList.remove('hidden');
    }

    solutionResult.classList.remove('hidden');
}

// Switch between file tabs in multi-file project
function switchFileTab(event) {
    const fileIndex = event.target.dataset.fileIndex;
    const fileContents = document.querySelectorAll('.file-content');
    fileContents.forEach(content => content.style.display = 'none');
    document.getElementById(`file-${fileIndex}`).style.display = 'block';

    const tabs = document.querySelectorAll('.file-tab');
    tabs.forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
}

// Copy individual file to clipboard
function copyFileToClipboard(event) {
    const fileIndex = event.target.dataset.fileIndex;
    const codeBlock = document.getElementById(`file-${fileIndex}`).querySelector('.code-block code');
    const code = codeBlock.textContent;

    navigator.clipboard.writeText(code).then(() => {
        const originalText = event.target.textContent;
        event.target.textContent = '✅ Copied!';
        setTimeout(() => {
            event.target.textContent = originalText;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy:', err);
    });
}

// Helper function to escape HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Render AI text with lightweight markdown-like parsing
function renderAiText(text) {
    if (!text) return '<em>No content</em>';

    const blocks = String(text).split('```');
    let html = '';

    blocks.forEach((block, index) => {
        const isCode = index % 2 === 1;

        if (isCode) {
            const lines = block.split('\n');
            const firstLine = lines[0].trim();
            const hasLang = /^[a-zA-Z0-9+#.-]+$/.test(firstLine);
            const code = hasLang ? lines.slice(1).join('\n') : block;
            const lang = hasLang ? firstLine : '';
            html += `
                <div class="code-panel">
                    <div class="code-panel-header">
                        <span class="code-panel-title">Code</span>
                        ${lang ? `<span class="code-panel-lang">${escapeHtml(lang)}</span>` : ''}
                    </div>
                    <pre class="code-block"><code>${escapeHtml(code.trim())}</code></pre>
                </div>
            `;
        } else {
            const safe = escapeHtml(block);
            html += renderTextBlock(safe);
        }
    });

    return html.trim();
}

function renderTextBlock(safeText) {
    const lines = safeText.split(/\r?\n/);
    let html = '';
    let inList = false;

    lines.forEach((line) => {
        const trimmed = line.trim();

        if (!trimmed) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            return;
        }

        const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
        if (headingMatch) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            const level = headingMatch[1].length;
            const title = formatInline(headingMatch[2]);
            const tag = level === 1 ? 'h3' : level === 2 ? 'h4' : 'h5';
            html += `<${tag}>${title}</${tag}>`;
            return;
        }

        const listMatch = trimmed.match(/^[-*]\s+(.*)$/);
        if (listMatch) {
            if (!inList) {
                html += '<ul class="markdown-list">';
                inList = true;
            }
            html += `<li>${formatInline(listMatch[1])}</li>`;
            return;
        }

        if (inList) {
            html += '</ul>';
            inList = false;
        }

        html += `<p>${formatInline(trimmed)}</p>`;
    });

    if (inList) html += '</ul>';
    return html;
}

function formatInline(text) {
    let out = text;
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    return out;
}
