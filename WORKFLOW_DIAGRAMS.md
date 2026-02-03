# 🔄 Workflow Visualization & Diagrams

## Complete Automation Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      PHASE 1: USER INITIATION                           │
└─────────────────────────────────────────────────────────────────────────┘

    USER INTERFACE
    ┌─────────────────────────────────────┐
    │  Select Issue from "To Do" List      │
    │  Click "Generate Solution" Button    │
    └────────────┬────────────────────────┘
                 │
                 ▼
    ┌─────────────────────────────────────┐
    │  Browser sends POST /api/solve      │
    │  with issueKey: "SCRUM-13"          │
    └────────────┬────────────────────────┘
                 │
┌────────────────┴──────────────────────────────────────────────────────┐
│              PHASE 2: AUTOMATIC BACKEND PROCESSING                    │
└────────────────┬──────────────────────────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  1. Fetch Issue from Jira                    │
    │     - Issue: SCRUM-13                        │
    │     - Current Status: "To Do"                │
    │     - Description: "Fix login button..."     │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  2. Update Jira Status                       │
    │     "To Do" → "In Progress" ⏳              │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  3. Get Repository Context                   │
    │     - Read project files                     │
    │     - Analyze structure                      │
    │     - Prepare context for AI                 │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  4. Call Groq AI API                         │
    │     Input:                                   │
    │     - Issue: "Fix login button..."           │
    │     - Context: Repository files              │
    │     - Model: openai/gpt-oss-120b             │
    │     - Tokens: 8192 max                       │
    │                                              │
    │     Output:                                  │
    │     - Solution explanation                   │
    │     - Code files (multi-file)                │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  5. GitHub: Create Issue Branch              │
    │     Branch Name: ai/SCRUM-13                 │
    │     Created From: main branch                │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  6. Commit Solution to Branch                │
    │     - Commit message: "[SCRUM-13] Solution"  │
    │     - Files: solution output                 │
    │     - Branch: ai/SCRUM-13                    │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  7. Create Pull Request                      │
    │     Title: "[SCRUM-13] Fix login button..."  │
    │     From: ai/SCRUM-13                        │
    │     To: main                                 │
    │     Includes: Solution & explanation         │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  8. Update Jira Status Again                 │
    │     "In Progress" → "In Review" 👀          │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  9. Return Results to Frontend               │
    │     - PR URL for GitHub                      │
    │     - Issue status: "In Review"              │
    │     - Solution explanation & code            │
    └────────────┬─────────────────────────────────┘
                 │
┌────────────────┴──────────────────────────────────────────────────────┐
│                 PHASE 3: USER CODE REVIEW                             │
└────────────────┬──────────────────────────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  User Reviews PR on GitHub                   │
    │  ✅ Review the generated code                 │
    │  ✅ Check correctness and style              │
    │  ✅ Click "Merge" button (or close)          │
    └────────────┬─────────────────────────────────┘
                 │
                 │ [PR Merged]
                 │
┌────────────────┴──────────────────────────────────────────────────────┐
│                 PHASE 4: AUTOMATIC WEBHOOK PROCESSING                │
└────────────────┬──────────────────────────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  1. GitHub Sends Webhook (via ngrok)         │
    │     Event: pull_request.closed               │
    │     Action: merged=true                      │
    │     PR Title: "[SCRUM-13] Fix button..."     │
    │     PR Number: #42                           │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  2. Server Receives Webhook                  │
    │     POST /api/webhook/github                 │
    │     (REQUIRES NGROK + SETUP)                 │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  3. Parse PR Details                         │
    │     - Extract: [SCRUM-13] from title         │
    │     - Verify: action === "closed"            │
    │     - Verify: merged === true (or via API)   │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  4. Update Jira                              │
    │     Call: PUT /jira/transitions               │
    │     Issue: SCRUM-13                          │
    │     Status: "Done" ✅                        │
    └────────────┬─────────────────────────────────┘
                 │
    ┌────────────▼─────────────────────────────────┐
    │  5. Workflow Complete!                       │
    │     Issue moves to "Done" status             │
    │     No manual updates needed                 │
    │     Automation successful! 🎉               │
    └─────────────────────────────────────────────┘
```

---

## Service Interaction Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                    Your Node.js Server                           │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Jira Service │  │ Groq Service │  │ GitHub Service│          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                 │                  │                   │
└─────────┼─────────────────┼──────────────────┼──────────────────┘
          │                 │                  │
          ▼                 ▼                  ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
    │ Jira Cloud   │  │ Groq API     │  │ GitHub API &     │
    │ REST API     │  │ (OpenAI compat)  │ Webhooks     │
    │              │  │              │  │                  │
    │ • Get issues │  │ • Generate   │  │ • Create branch │
    │ • Status     │  │   solutions  │  │ • Commit code   │
    │   transitions│  │ • Parse code │  │ • Create PR     │
    │ • Details    │  │ • Handle     │  │ • Verify merge  │
    │              │  │   errors     │  │ • Receive       │
    │              │  │              │  │   notifications │
    └──────────────┘  └──────────────┘  └──────────────────┘
```

---

## Status Transition State Machine

```
                         ┌─────────────────────┐
                         │   Start: "To Do"    │
                         │   (Issue created)   │
                         └──────────┬──────────┘
                                    │
                    [User generates solution]
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │  "In Progress" ⏳   │
                         │  (AI generating)    │
                         │  (Groq running)     │
                         └──────────┬──────────┘
                                    │
                [AI done, code committed, PR created]
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │  "In Review" 👀     │
                         │  (PR awaiting merge)│
                         └──────────┬──────────┘
                                    │
                    ┌───────────────┴──────────────────┐
                    │                                  │
        [PR Merged via webhook]         [PR Closed without merge]
                    │                                  │
                    ▼                                  ▼
        ┌──────────────────────┐        ┌──────────────────────┐
        │   "Done" ✅          │        │   "To Do" (reopened) │
        │ (Solution deployed)  │        │ (Try alternative)    │
        └──────────────────────┘        └──────────────────────┘
                    │
                    │ [Protected: Never reverts]
                    │
                 [END] ✅
```

**Key Transitions:**
- `To Do` → `In Progress`: User clicks "Generate Solution"
- `In Progress` → `In Review`: Solution generated, PR created
- `In Review` → `Done`: PR merged (via webhook)
- `In Review` → `To Do`: PR closed without merge (optional)
- `Done` → Protected: Never reverts to earlier states

---

## Data Flow Diagram

```
┌────────────────────┐
│  Jira Issue        │
│  SCRUM-13          │
│  Status: To Do     │
└────────┬───────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Backend Processing                 │
├─────────────────────────────────────┤
│  1. Issue fetched (Jira API)        │
│  2. Status → In Progress            │
│  3. Context prepared                │
│  4. AI prompt generated             │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Groq AI API                        │
├─────────────────────────────────────┤
│  Input:                             │
│  • Issue description                │
│  • Repository context               │
│  • 8192 token limit                 │
│                                     │
│  Output:                            │
│  • Solution explanation             │
│  • Multi-file code                  │
│  • Implementation guide             │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  GitHub Operations                  │
├─────────────────────────────────────┤
│  1. Branch created: ai/SCRUM-13     │
│  2. Code committed                  │
│  3. PR created                      │
│  4. Jira status → In Review         │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Frontend Display                   │
├─────────────────────────────────────┤
│  Shows:                             │
│  • Solution explanation (markdown)  │
│  • Code blocks (highlighted)        │
│  • File tabs (multi-file)           │
│  • PR link (GitHub)                 │
│  • Status: "In Review"              │
└─────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  User Code Review on GitHub         │
│  (Merge or Close PR)                │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  GitHub Webhook Event               │
│  (via ngrok tunnel)                 │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Server Webhook Handler             │
├─────────────────────────────────────┤
│  1. Parse PR title → ISSUE KEY      │
│  2. Verify merge status             │
│  3. Call Jira API                   │
│  4. Jira update → Done              │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Jira Issue                         │
│  SCRUM-13                           │
│  Status: Done ✅                    │
│  (Workflow Complete)                │
└─────────────────────────────────────┘
```

---

## API Endpoint Call Sequence

```
User                    Frontend               Backend                  Jira/GitHub/Groq
│                       │                      │                        │
├──[Click Generate]────▶│                      │                        │
│                       │                      │                        │
│                       ├─[POST /api/solve]───▶│                        │
│                       │                      │                        │
│                       │                      ├────[Get issue]────────▶│ (Jira)
│                       │                      │◀───[Issue data]────────┤
│                       │                      │                        │
│                       │                      ├────[Update status]───▶│ (Jira)
│                       │                      │◀───[Success]──────────┤
│                       │                      │                        │
│                       │                      ├────[Get context]─────▶│ (GitHub)
│                       │                      │◀───[Files]────────────┤
│                       │                      │                        │
│                       │                      ├────[Generate]────────▶│ (Groq)
│                       │                      │◀───[Solution]─────────┤
│                       │                      │                        │
│                       │                      ├────[Create branch]───▶│ (GitHub)
│                       │                      │◀───[Branch]───────────┤
│                       │                      │                        │
│                       │                      ├────[Commit code]─────▶│ (GitHub)
│                       │                      │◀───[Commit SHA]───────┤
│                       │                      │                        │
│                       │                      ├────[Create PR]───────▶│ (GitHub)
│                       │                      │◀───[PR URL]───────────┤
│                       │                      │                        │
│                       │                      ├────[Update status]───▶│ (Jira)
│                       │                      │◀───[Success]──────────┤
│                       │                      │                        │
│                       │◀─[200 + PR URL]──────┤                        │
│                       │                      │                        │
│◀─[Display results]────┤                      │                        │
│                       │                        │                        │
│                   [User reviews on GitHub]     │                        │
│                                               │                        │
│                                               │                        │
│                                    [PR Merged Event]                   │
│                                               │                        │
│                       ◀─[Webhook]─────────────┤ (GitHub)              │
│                       │                      │                        │
│                       │                      ├────[Parse PR]─────────┤ (GitHub)
│                       │                      │◀───[PR Data]──────────┤
│                       │                      │                        │
│                       │                      ├────[Update status]───▶│ (Jira)
│                       │                      │◀───[Success]──────────┤
│                       │                      │                        │
│                   [Issue in "Done"]           │                        │
│                       │                      │                        │
```

---

## Branching Strategy

```
main branch (production)
│
├─── Original state
│    - code/file1.js
│    - code/file2.js
│    - README.md
│
├─── ai/SCRUM-13 branch (created for issue)
│    │
│    ├─ Commit: "[SCRUM-13] Solution"
│    │  - Modified: code/file1.js
│    │  - New: code/login-button.js
│    │  - Modified: code/file2.js
│    │
│    └─ Pull Request: "[SCRUM-13] Fix login button"
│       Status: Review (awaiting merge)
│
├─── ai/SCRUM-7 branch (created for another issue)
│    │
│    ├─ Commit: "[SCRUM-7] Solution"
│    │  - New: config/settings.json
│    │  - Modified: code/file1.js
│    │
│    └─ Pull Request: "[SCRUM-7] Add configuration"
│       Status: Review (awaiting merge)
│
└─── After SCRUM-13 PR Merged
     - code/file1.js (updated)
     - code/file2.js (updated)
     - code/login-button.js (NEW)
     - ai/SCRUM-13 branch deleted
     - ai/SCRUM-7 branch still exists
```

**Benefits:**
- ✅ Each issue isolated on own branch
- ✅ Easy to review which files changed for which issue
- ✅ Can have multiple PRs in review simultaneously
- ✅ No conflicts from parallel development
- ✅ Clear history of what was fixed when

---

## Webhook Event Details

```
GitHub Sends:
POST /api/webhook/github
Content-Type: application/json

{
  "action": "closed",
  "number": 42,
  "pull_request": {
    "id": 1234567,
    "title": "[SCRUM-13] Fix login button",
    "head": {
      "ref": "ai/SCRUM-13",
      "sha": "abc123def456"
    },
    "base": {
      "ref": "main"
    },
    "merged": true,
    "merged_at": "2024-01-15T10:30:00Z",
    "merged_by": {
      "login": "developer-user"
    }
  },
  "repository": {
    "name": "your-repo",
    "full_name": "username/your-repo"
  }
}

Server Processes:
1. Extracts: "SCRUM-13" from title
2. Verifies: merged === true
3. Calls Jira API:
   PUT /rest/api/3/issues/SCRUM-13/transitions
   {
     "transition": {
       "id": "done-transition-id"
     }
   }
4. Jira updates issue to "Done"
5. Issue appears in "Done" column immediately
```

---

## Success Indicators

```
✅ All Steps Complete:
│
├─ Issue in Jira "To Do" column
├─ Clicked "Generate Solution"
├─ Issue moved to "In Progress" (visible in Jira)
├─ AI generated solution (code shown in UI)
├─ Code committed to ai/SCRUM-13 branch
├─ PR created on GitHub (link shown)
├─ Issue moved to "In Review" (visible in Jira)
├─ You reviewed and merged the PR
├─ GitHub notified server via webhook
├─ Server processed webhook
├─ Issue moved to "Done" (visible in Jira) ✅
│
└─ Workflow Complete! 🎉
```

---

This visualization shows the complete flow from issue creation to "Done" status. The entire process is automated except for the user's code review and PR merge decision.
