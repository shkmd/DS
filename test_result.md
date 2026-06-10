#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  DesignGit - DesignJoy-inspired subscription platform. Clients subscribe to monthly plans (Starter ₹24,999 / 1 active task, Growth ₹49,999 / 2 active, Premium ₹79,999 / 3 active). Submit unlimited requests across Design/Dev/SEO/Marketing categories. Key feature: Task Queue System where only N tasks are active at a time and queue auto-promotes when a task completes. Pause/resume subscription with day-balance tracking. Admin dashboard with MRR/ARR/stats.

backend:
  - task: "Auth (signup/login) and /api/me"
    implemented: true
    working: true
    file: "/app/app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "Email/password auth. token=userId stored in localStorage. Bearer auth. Seeds admin@designgit.com / admin123 on first DB connect."
        -working: true
        -agent: "testing"
        -comment: "TESTED & WORKING. POST /api/auth/signup returns {token, user}. POST /api/auth/login validates credentials and returns token. GET /api/me with Bearer token returns user info. Admin login working with seeded credentials."

  - task: "Subscription: subscribe / pause / resume / cancel"
    implemented: true
    working: true
    file: "/app/app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "POST /api/subscribe {plan}. Pause computes remaining days from subscriptionStart. Resume sets new start using saved pauseRemainingDays."
        -working: true
        -agent: "testing"
        -comment: "TESTED & WORKING. Subscribe sets plan and status='active'. Pause correctly computes remaining days (~30 for new subscription). Resume restores status='active' and triggers auto-promotion. Cancel sets status='cancelled'. All endpoints working correctly."

  - task: "Requests CRUD + Task Queue auto-promotion (CORE FEATURE)"
    implemented: true
    working: true
    file: "/app/app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "POST /api/requests creates request in 'queue', then autoPromote() promotes up to PLAN_LIMIT tasks to 'in_progress'. PLAN_LIMITS = starter:1, growth:2, premium:3. Also auto-promotes on subscribe/resume and after completion."
        -working: true
        -agent: "testing"
        -comment: "TESTED & WORKING PERFECTLY! CORE FEATURE VERIFIED. Starter plan (limit=1): submitted 3 requests, exactly 1 became 'in_progress', 2 stayed in 'queue'. After admin marked first as completed, next queued task auto-promoted to 'in_progress'. Submitted 4th request, correctly went to queue. Marked another as completed, next auto-promoted. Growth plan (limit=2): submitted 4 requests, exactly 2 became 'in_progress', 2 in queue. Auto-promotion working flawlessly. Request blocking also working: returns 400 when no subscription or when paused."

  - task: "Comments, revision, approve flow"
    implemented: true
    working: true
    file: "/app/app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "POST /api/requests/:id/comment, /revision (back to in_progress), /approve (-> completed + auto promote next)."
        -working: true
        -agent: "testing"
        -comment: "TESTED & WORKING. POST /api/requests/:id/comment adds comment successfully. POST /api/requests/:id/revision changes status back to 'in_progress'. POST /api/requests/:id/approve changes status to 'completed' and triggers auto-promotion. All endpoints functioning correctly."

  - task: "Admin endpoints (stats, list, status, deliver)"
    implemented: true
    working: true
    file: "/app/app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "GET /api/admin/stats (MRR/ARR/counts), GET /api/admin/requests (with client info), POST /api/admin/requests/:id/status, /deliver."
        -working: true
        -agent: "testing"
        -comment: "TESTED & WORKING. GET /api/admin/stats returns correct MRR (sum of active subscriber plan prices), ARR (MRR * 12), activeSubscribers count, totalClients, requestsByStatus breakdown. Verified MRR calculation: 6 active subscribers = ₹199,994 MRR. GET /api/admin/requests returns all requests with client info. POST /api/admin/requests/:id/status updates status and triggers auto-promotion. POST /api/admin/requests/:id/deliver changes status to 'delivered' and adds deliverable. All admin endpoints working correctly."

frontend:
  - task: "Landing, auth, client kanban dashboard, admin dashboard"
    implemented: true
    working: "NA"
    file: "/app/app/page.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        -working: "NA"
        -agent: "main"
        -comment: "Single-page client app: landing -> auth -> dashboard (with plan-picker if no plan, else 4-col Kanban). Admin dashboard separate. Request detail dialog with comments, revision, approve, deliver."

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 1

test_plan:
  current_focus:
    - "Auth (signup/login) and /api/me"
    - "Subscription: subscribe / pause / resume / cancel"
    - "Requests CRUD + Task Queue auto-promotion (CORE FEATURE)"
    - "Admin endpoints (stats, list, status, deliver)"
    - "Comments, revision, approve flow"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
    -agent: "main"
    -message: "MVP built in one shot. Please test the backend end-to-end. CORE FEATURE TO VERIFY: Task queue auto-promotion. Scenario: subscribe to 'starter' plan (1 active), submit 3 requests -> first should be 'in_progress', other 2 'queue'. After admin marks first as 'completed', the next queued task should auto-promote to 'in_progress'. Also test pause (records remaining days), resume (restarts with saved days), and admin stats (MRR computed from active subscribers). Admin login: admin@designgit.com / admin123."
    -agent: "testing"
    -message: "BACKEND TESTING COMPLETE - ALL TESTS PASSED (6/6 core tests + all additional endpoints). CORE FEATURE (Task Queue Auto-Promotion) verified and working perfectly. Tested: Auth, Subscription (subscribe/pause/resume/cancel), Request CRUD with auto-promotion, Comments, Revision, Approve, Admin endpoints (stats/list/status/deliver). All endpoints returning correct responses. MRR calculation verified. Request blocking (no subscription, paused) working correctly. No issues found. Backend is production-ready."
