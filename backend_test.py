#!/usr/bin/env python3
"""
DesignGit Backend API Test Suite
Tests all backend endpoints with focus on Task Queue auto-promotion (CORE FEATURE)
"""

import requests
import json
import time
from datetime import datetime

# Base URL from .env
BASE_URL = "https://design-subscribe.preview.emergentagent.com/api"

# Test data
TEST_EMAIL = f"testclient_{int(time.time())}@example.com"
TEST_PASSWORD = "testpass123"
TEST_NAME = "Test Client"

ADMIN_EMAIL = "admin@designgit.com"
ADMIN_PASSWORD = "admin123"

# Colors for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def log_test(name):
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}TEST: {name}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")

def log_success(msg):
    print(f"{GREEN}✓ {msg}{RESET}")

def log_error(msg):
    print(f"{RED}✗ {msg}{RESET}")

def log_info(msg):
    print(f"{YELLOW}ℹ {msg}{RESET}")

def make_request(method, endpoint, token=None, data=None):
    """Make HTTP request with error handling"""
    url = f"{BASE_URL}/{endpoint}"
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    
    try:
        if method == 'GET':
            resp = requests.get(url, headers=headers, timeout=10)
        elif method == 'POST':
            resp = requests.post(url, headers=headers, json=data, timeout=10)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        log_info(f"{method} {endpoint} -> {resp.status_code}")
        return resp
    except Exception as e:
        log_error(f"Request failed: {e}")
        return None

# Test 1: Auth - Signup
def test_auth_signup():
    log_test("Auth - Signup")
    try:
        resp = make_request('POST', 'auth/signup', data={
            'email': TEST_EMAIL,
            'password': TEST_PASSWORD,
            'name': TEST_NAME
        })
        
        if not resp:
            log_error("No response from signup")
            return None
        
        if resp.status_code != 200:
            log_error(f"Signup failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        if 'token' not in data or 'user' not in data:
            log_error(f"Missing token or user in response: {data}")
            return None
        
        log_success(f"Signup successful - Token: {data['token'][:20]}...")
        log_success(f"User: {data['user']['email']} (role: {data['user']['role']})")
        return data['token']
    except Exception as e:
        log_error(f"Signup test failed: {e}")
        return None

# Test 2: Auth - Login
def test_auth_login(email, password):
    log_test(f"Auth - Login ({email})")
    try:
        resp = make_request('POST', 'auth/login', data={
            'email': email,
            'password': password
        })
        
        if not resp:
            log_error("No response from login")
            return None
        
        if resp.status_code != 200:
            log_error(f"Login failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        if 'token' not in data:
            log_error(f"Missing token in response: {data}")
            return None
        
        log_success(f"Login successful - Token: {data['token'][:20]}...")
        return data['token']
    except Exception as e:
        log_error(f"Login test failed: {e}")
        return None

# Test 3: /api/me
def test_me_endpoint(token):
    log_test("GET /api/me")
    try:
        resp = make_request('GET', 'me', token=token)
        
        if not resp:
            log_error("No response from /api/me")
            return False
        
        if resp.status_code != 200:
            log_error(f"/api/me failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if 'user' not in data:
            log_error(f"Missing user in response: {data}")
            return False
        
        user = data['user']
        log_success(f"User info retrieved: {user['email']} (plan: {user.get('plan', 'none')})")
        return True
    except Exception as e:
        log_error(f"/api/me test failed: {e}")
        return False

# Test 4: Subscribe
def test_subscribe(token, plan):
    log_test(f"Subscribe to {plan} plan")
    try:
        resp = make_request('POST', 'subscribe', token=token, data={'plan': plan})
        
        if not resp:
            log_error("No response from subscribe")
            return False
        
        if resp.status_code != 200:
            log_error(f"Subscribe failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if 'user' not in data:
            log_error(f"Missing user in response: {data}")
            return False
        
        user = data['user']
        if user['plan'] != plan or user['status'] != 'active':
            log_error(f"Plan not set correctly: plan={user['plan']}, status={user['status']}")
            return False
        
        log_success(f"Subscribed to {plan} plan - Status: {user['status']}")
        log_success(f"Subscription start: {user.get('subscriptionStart', 'N/A')}")
        return True
    except Exception as e:
        log_error(f"Subscribe test failed: {e}")
        return False

# Test 5: Create Request
def test_create_request(token, title, category="Design", description="Test description", priority="normal"):
    log_test(f"Create Request: {title}")
    try:
        resp = make_request('POST', 'requests', token=token, data={
            'title': title,
            'category': category,
            'description': description,
            'priority': priority
        })
        
        if not resp:
            log_error("No response from create request")
            return None
        
        if resp.status_code != 200:
            log_error(f"Create request failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        if 'request' not in data:
            log_error(f"Missing request in response: {data}")
            return None
        
        req = data['request']
        log_success(f"Request created: {req['_id'][:20]}... - Status: {req['status']}")
        return req['_id']
    except Exception as e:
        log_error(f"Create request test failed: {e}")
        return None

# Test 6: Get Requests
def test_get_requests(token):
    log_test("GET /api/requests")
    try:
        resp = make_request('GET', 'requests', token=token)
        
        if not resp:
            log_error("No response from get requests")
            return None
        
        if resp.status_code != 200:
            log_error(f"Get requests failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        if 'requests' not in data:
            log_error(f"Missing requests in response: {data}")
            return None
        
        requests_list = data['requests']
        log_success(f"Retrieved {len(requests_list)} requests")
        
        # Show status breakdown
        status_counts = {}
        for req in requests_list:
            status = req['status']
            status_counts[status] = status_counts.get(status, 0) + 1
        
        for status, count in status_counts.items():
            log_info(f"  {status}: {count}")
        
        return requests_list
    except Exception as e:
        log_error(f"Get requests test failed: {e}")
        return None

# Test 7: Pause Subscription
def test_pause_subscription(token):
    log_test("Pause Subscription")
    try:
        resp = make_request('POST', 'subscription/pause', token=token)
        
        if not resp:
            log_error("No response from pause")
            return None
        
        if resp.status_code != 200:
            log_error(f"Pause failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        if 'user' not in data:
            log_error(f"Missing user in response: {data}")
            return None
        
        user = data['user']
        if user['status'] != 'paused':
            log_error(f"Status not paused: {user['status']}")
            return None
        
        remaining = user.get('pauseRemainingDays', 0)
        log_success(f"Subscription paused - Remaining days: {remaining}")
        return remaining
    except Exception as e:
        log_error(f"Pause test failed: {e}")
        return None

# Test 8: Resume Subscription
def test_resume_subscription(token):
    log_test("Resume Subscription")
    try:
        resp = make_request('POST', 'subscription/resume', token=token)
        
        if not resp:
            log_error("No response from resume")
            return False
        
        if resp.status_code != 200:
            log_error(f"Resume failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if 'user' not in data:
            log_error(f"Missing user in response: {data}")
            return False
        
        user = data['user']
        if user['status'] != 'active':
            log_error(f"Status not active: {user['status']}")
            return False
        
        log_success(f"Subscription resumed - Status: {user['status']}")
        return True
    except Exception as e:
        log_error(f"Resume test failed: {e}")
        return False

# Test 9: Admin Login
def test_admin_login():
    log_test("Admin Login")
    return test_auth_login(ADMIN_EMAIL, ADMIN_PASSWORD)

# Test 10: Admin Get Requests
def test_admin_get_requests(admin_token):
    log_test("Admin - GET /api/admin/requests")
    try:
        resp = make_request('GET', 'admin/requests', token=admin_token)
        
        if not resp:
            log_error("No response from admin get requests")
            return None
        
        if resp.status_code != 200:
            log_error(f"Admin get requests failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        if 'requests' not in data:
            log_error(f"Missing requests in response: {data}")
            return None
        
        requests_list = data['requests']
        log_success(f"Admin retrieved {len(requests_list)} requests")
        
        # Check if client info is included
        for req in requests_list[:3]:  # Check first 3
            if 'client' in req and req['client']:
                log_info(f"  Request {req['_id'][:10]}... by {req['client'].get('email', 'unknown')}")
        
        return requests_list
    except Exception as e:
        log_error(f"Admin get requests test failed: {e}")
        return None

# Test 11: Admin Update Request Status
def test_admin_update_status(admin_token, request_id, status):
    log_test(f"Admin - Update Request Status to {status}")
    try:
        resp = make_request('POST', f'admin/requests/{request_id}/status', token=admin_token, data={'status': status})
        
        if not resp:
            log_error("No response from admin update status")
            return False
        
        if resp.status_code != 200:
            log_error(f"Admin update status failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if not data.get('ok'):
            log_error(f"Update not ok: {data}")
            return False
        
        log_success(f"Request {request_id[:20]}... status updated to {status}")
        return True
    except Exception as e:
        log_error(f"Admin update status test failed: {e}")
        return False

# Test 12: Admin Stats
def test_admin_stats(admin_token):
    log_test("Admin - GET /api/admin/stats")
    try:
        resp = make_request('GET', 'admin/stats', token=admin_token)
        
        if not resp:
            log_error("No response from admin stats")
            return None
        
        if resp.status_code != 200:
            log_error(f"Admin stats failed: {resp.status_code} - {resp.text}")
            return None
        
        data = resp.json()
        required_fields = ['mrr', 'arr', 'activeSubscribers', 'totalClients', 'requestsByStatus', 'totalRequests']
        for field in required_fields:
            if field not in data:
                log_error(f"Missing field in stats: {field}")
                return None
        
        log_success(f"MRR: ₹{data['mrr']:,}")
        log_success(f"ARR: ₹{data['arr']:,}")
        log_success(f"Active Subscribers: {data['activeSubscribers']}")
        log_success(f"Total Clients: {data['totalClients']}")
        log_success(f"Total Requests: {data['totalRequests']}")
        log_info(f"Requests by status: {data['requestsByStatus']}")
        
        return data
    except Exception as e:
        log_error(f"Admin stats test failed: {e}")
        return None

# Test 13: Comment on Request
def test_add_comment(token, request_id, message):
    log_test(f"Add Comment to Request")
    try:
        resp = make_request('POST', f'requests/{request_id}/comment', token=token, data={'message': message})
        
        if not resp:
            log_error("No response from add comment")
            return False
        
        if resp.status_code != 200:
            log_error(f"Add comment failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if 'comment' not in data:
            log_error(f"Missing comment in response: {data}")
            return False
        
        log_success(f"Comment added: {message[:50]}...")
        return True
    except Exception as e:
        log_error(f"Add comment test failed: {e}")
        return False

# Test 14: Request Revision
def test_request_revision(token, request_id):
    log_test(f"Request Revision")
    try:
        resp = make_request('POST', f'requests/{request_id}/revision', token=token)
        
        if not resp:
            log_error("No response from request revision")
            return False
        
        if resp.status_code != 200:
            log_error(f"Request revision failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if not data.get('ok'):
            log_error(f"Revision not ok: {data}")
            return False
        
        log_success(f"Revision requested for {request_id[:20]}...")
        return True
    except Exception as e:
        log_error(f"Request revision test failed: {e}")
        return False

# Test 15: Approve Request
def test_approve_request(token, request_id):
    log_test(f"Approve Request")
    try:
        resp = make_request('POST', f'requests/{request_id}/approve', token=token)
        
        if not resp:
            log_error("No response from approve request")
            return False
        
        if resp.status_code != 200:
            log_error(f"Approve request failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if not data.get('ok'):
            log_error(f"Approve not ok: {data}")
            return False
        
        log_success(f"Request {request_id[:20]}... approved")
        return True
    except Exception as e:
        log_error(f"Approve request test failed: {e}")
        return False

# Test 16: Admin Deliver
def test_admin_deliver(admin_token, request_id):
    log_test(f"Admin - Deliver Request")
    try:
        resp = make_request('POST', f'admin/requests/{request_id}/deliver', token=admin_token, data={
            'files': ['https://example.com/design.png'],
            'note': 'Here is your design'
        })
        
        if not resp:
            log_error("No response from admin deliver")
            return False
        
        if resp.status_code != 200:
            log_error(f"Admin deliver failed: {resp.status_code} - {resp.text}")
            return False
        
        data = resp.json()
        if not data.get('ok'):
            log_error(f"Deliver not ok: {data}")
            return False
        
        log_success(f"Request {request_id[:20]}... delivered")
        return True
    except Exception as e:
        log_error(f"Admin deliver test failed: {e}")
        return False

# CRITICAL TEST: Task Queue Auto-Promotion
def test_task_queue_auto_promotion():
    log_test("CRITICAL TEST: Task Queue Auto-Promotion")
    print(f"\n{YELLOW}This is the CORE FEATURE of DesignGit{RESET}\n")
    
    try:
        # Step 1: Create new client
        log_info("Step 1: Creating new client...")
        client_token = test_auth_signup()
        if not client_token:
            log_error("Failed to create client")
            return False
        
        # Step 2: Subscribe to starter plan (limit=1)
        log_info("Step 2: Subscribing to starter plan (limit=1 active task)...")
        if not test_subscribe(client_token, 'starter'):
            log_error("Failed to subscribe")
            return False
        
        # Step 3: Submit 3 requests
        log_info("Step 3: Submitting 3 requests...")
        req_ids = []
        for i in range(3):
            req_id = test_create_request(client_token, f"Design Task {i+1}", "Design", f"Description for task {i+1}")
            if not req_id:
                log_error(f"Failed to create request {i+1}")
                return False
            req_ids.append(req_id)
            time.sleep(0.5)  # Small delay between requests
        
        # Step 4: Verify exactly 1 is 'in_progress', 2 are 'queue'
        log_info("Step 4: Verifying task queue state...")
        time.sleep(1)  # Wait for auto-promotion
        requests = test_get_requests(client_token)
        if not requests:
            log_error("Failed to get requests")
            return False
        
        in_progress_count = sum(1 for r in requests if r['status'] == 'in_progress')
        queue_count = sum(1 for r in requests if r['status'] == 'queue')
        
        if in_progress_count != 1:
            log_error(f"Expected 1 in_progress task, got {in_progress_count}")
            log_error(f"Request statuses: {[(r['title'], r['status']) for r in requests]}")
            return False
        
        if queue_count != 2:
            log_error(f"Expected 2 queued tasks, got {queue_count}")
            log_error(f"Request statuses: {[(r['title'], r['status']) for r in requests]}")
            return False
        
        log_success(f"✓ Correct initial state: 1 in_progress, 2 in queue")
        
        # Step 5: Admin marks first as completed
        log_info("Step 5: Admin marking first task as completed...")
        admin_token = test_admin_login()
        if not admin_token:
            log_error("Failed to login as admin")
            return False
        
        # Find the in_progress task
        in_progress_task = next((r for r in requests if r['status'] == 'in_progress'), None)
        if not in_progress_task:
            log_error("No in_progress task found")
            return False
        
        if not test_admin_update_status(admin_token, in_progress_task['_id'], 'completed'):
            log_error("Failed to mark task as completed")
            return False
        
        # Step 6: Verify next queued task auto-promotes
        log_info("Step 6: Verifying auto-promotion after completion...")
        time.sleep(1)  # Wait for auto-promotion
        requests_after = test_get_requests(client_token)
        if not requests_after:
            log_error("Failed to get requests after completion")
            return False
        
        in_progress_count_after = sum(1 for r in requests_after if r['status'] == 'in_progress')
        queue_count_after = sum(1 for r in requests_after if r['status'] == 'queue')
        completed_count_after = sum(1 for r in requests_after if r['status'] == 'completed')
        
        if in_progress_count_after != 1:
            log_error(f"Expected 1 in_progress task after completion, got {in_progress_count_after}")
            log_error(f"Request statuses: {[(r['title'], r['status']) for r in requests_after]}")
            return False
        
        if queue_count_after != 1:
            log_error(f"Expected 1 queued task after completion, got {queue_count_after}")
            log_error(f"Request statuses: {[(r['title'], r['status']) for r in requests_after]}")
            return False
        
        if completed_count_after != 1:
            log_error(f"Expected 1 completed task, got {completed_count_after}")
            return False
        
        log_success(f"✓ Auto-promotion works! After completion: 1 in_progress, 1 queue, 1 completed")
        
        # Step 7: Submit 4th request - should go to queue
        log_info("Step 7: Submitting 4th request (should go to queue)...")
        req_id_4 = test_create_request(client_token, "Design Task 4", "Design", "Description for task 4")
        if not req_id_4:
            log_error("Failed to create 4th request")
            return False
        
        time.sleep(1)
        requests_with_4 = test_get_requests(client_token)
        if not requests_with_4:
            log_error("Failed to get requests after 4th submission")
            return False
        
        in_progress_count_4 = sum(1 for r in requests_with_4 if r['status'] == 'in_progress')
        queue_count_4 = sum(1 for r in requests_with_4 if r['status'] == 'queue')
        
        if in_progress_count_4 != 1:
            log_error(f"Expected 1 in_progress task after 4th submission, got {in_progress_count_4}")
            return False
        
        if queue_count_4 != 2:
            log_error(f"Expected 2 queued tasks after 4th submission, got {queue_count_4}")
            return False
        
        log_success(f"✓ 4th request correctly went to queue: 1 in_progress, 2 queue")
        
        # Step 8: Mark another as completed -> next promotes
        log_info("Step 8: Marking another task as completed to verify continued auto-promotion...")
        current_in_progress = next((r for r in requests_with_4 if r['status'] == 'in_progress'), None)
        if not current_in_progress:
            log_error("No in_progress task found for step 8")
            return False
        
        if not test_admin_update_status(admin_token, current_in_progress['_id'], 'completed'):
            log_error("Failed to mark second task as completed")
            return False
        
        time.sleep(1)
        requests_final = test_get_requests(client_token)
        if not requests_final:
            log_error("Failed to get final requests")
            return False
        
        in_progress_count_final = sum(1 for r in requests_final if r['status'] == 'in_progress')
        queue_count_final = sum(1 for r in requests_final if r['status'] == 'queue')
        completed_count_final = sum(1 for r in requests_final if r['status'] == 'completed')
        
        if in_progress_count_final != 1:
            log_error(f"Expected 1 in_progress task in final state, got {in_progress_count_final}")
            return False
        
        if queue_count_final != 1:
            log_error(f"Expected 1 queued task in final state, got {queue_count_final}")
            return False
        
        if completed_count_final != 2:
            log_error(f"Expected 2 completed tasks in final state, got {completed_count_final}")
            return False
        
        log_success(f"✓ Continued auto-promotion works! Final: 1 in_progress, 1 queue, 2 completed")
        
        print(f"\n{GREEN}{'='*80}{RESET}")
        print(f"{GREEN}TASK QUEUE AUTO-PROMOTION TEST PASSED!{RESET}")
        print(f"{GREEN}{'='*80}{RESET}\n")
        
        return True
        
    except Exception as e:
        log_error(f"Task queue auto-promotion test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

# Test: Cannot create request without subscription
def test_no_subscription_request():
    log_test("Test: Cannot create request without subscription")
    try:
        # Create new client without subscription
        email = f"nosub_{int(time.time())}@example.com"
        resp = make_request('POST', 'auth/signup', data={
            'email': email,
            'password': 'test123',
            'name': 'No Sub User'
        })
        
        if not resp or resp.status_code != 200:
            log_error("Failed to create test user")
            return False
        
        token = resp.json()['token']
        
        # Try to create request without subscription
        resp = make_request('POST', 'requests', token=token, data={
            'title': 'Should Fail',
            'category': 'Design',
            'description': 'This should fail'
        })
        
        if resp is None:
            log_error("No response from create request")
            return False
        
        if resp.status_code == 200:
            log_error("Request creation should have failed without subscription!")
            return False
        
        if resp.status_code != 400:
            log_error(f"Expected 400 status, got {resp.status_code}")
            return False
        
        log_success("✓ Correctly blocked request creation without subscription (400)")
        return True
        
    except Exception as e:
        log_error(f"No subscription test failed: {e}")
        return False

# Test: Cannot create request while paused
def test_paused_subscription_request():
    log_test("Test: Cannot create request while paused")
    try:
        # Create client and subscribe
        email = f"paused_{int(time.time())}@example.com"
        resp = make_request('POST', 'auth/signup', data={
            'email': email,
            'password': 'test123',
            'name': 'Paused User'
        })
        
        if not resp or resp.status_code != 200:
            log_error("Failed to create test user")
            return False
        
        token = resp.json()['token']
        
        # Subscribe
        if not test_subscribe(token, 'starter'):
            log_error("Failed to subscribe")
            return False
        
        # Pause subscription
        remaining = test_pause_subscription(token)
        if remaining is None:
            log_error("Failed to pause subscription")
            return False
        
        # Try to create request while paused
        resp = make_request('POST', 'requests', token=token, data={
            'title': 'Should Fail',
            'category': 'Design',
            'description': 'This should fail'
        })
        
        if resp is None:
            log_error("No response from create request")
            return False
        
        if resp.status_code == 200:
            log_error("Request creation should have failed while paused!")
            return False
        
        if resp.status_code != 400:
            log_error(f"Expected 400 status, got {resp.status_code}")
            return False
        
        log_success("✓ Correctly blocked request creation while paused (400)")
        return True
        
    except Exception as e:
        log_error(f"Paused subscription test failed: {e}")
        return False

# Test: Growth plan with 2 active tasks
def test_growth_plan_two_active():
    log_test("Test: Growth plan with 2 active tasks")
    try:
        # Create client
        email = f"growth_{int(time.time())}@example.com"
        resp = make_request('POST', 'auth/signup', data={
            'email': email,
            'password': 'test123',
            'name': 'Growth User'
        })
        
        if not resp or resp.status_code != 200:
            log_error("Failed to create test user")
            return False
        
        token = resp.json()['token']
        
        # Subscribe to growth plan (limit=2)
        if not test_subscribe(token, 'growth'):
            log_error("Failed to subscribe to growth")
            return False
        
        # Submit 4 requests
        log_info("Submitting 4 requests...")
        for i in range(4):
            req_id = test_create_request(token, f"Growth Task {i+1}", "Design", f"Description {i+1}")
            if not req_id:
                log_error(f"Failed to create request {i+1}")
                return False
            time.sleep(0.5)
        
        # Verify 2 are in_progress, 2 are queue
        time.sleep(1)
        requests = test_get_requests(token)
        if not requests:
            log_error("Failed to get requests")
            return False
        
        in_progress_count = sum(1 for r in requests if r['status'] == 'in_progress')
        queue_count = sum(1 for r in requests if r['status'] == 'queue')
        
        if in_progress_count != 2:
            log_error(f"Expected 2 in_progress tasks for growth plan, got {in_progress_count}")
            log_error(f"Request statuses: {[(r['title'], r['status']) for r in requests]}")
            return False
        
        if queue_count != 2:
            log_error(f"Expected 2 queued tasks, got {queue_count}")
            return False
        
        log_success(f"✓ Growth plan correctly has 2 active tasks: 2 in_progress, 2 queue")
        return True
        
    except Exception as e:
        log_error(f"Growth plan test failed: {e}")
        return False

# Test: Pause and Resume with auto-promotion
def test_pause_resume_auto_promotion():
    log_test("Test: Pause and Resume with auto-promotion")
    try:
        # Create client and subscribe
        email = f"pauseresume_{int(time.time())}@example.com"
        resp = make_request('POST', 'auth/signup', data={
            'email': email,
            'password': 'test123',
            'name': 'Pause Resume User'
        })
        
        if not resp or resp.status_code != 200:
            log_error("Failed to create test user")
            return False
        
        token = resp.json()['token']
        
        # Subscribe to starter
        if not test_subscribe(token, 'starter'):
            log_error("Failed to subscribe")
            return False
        
        # Create 2 requests
        for i in range(2):
            req_id = test_create_request(token, f"Pause Test {i+1}", "Design", f"Description {i+1}")
            if not req_id:
                log_error(f"Failed to create request {i+1}")
                return False
            time.sleep(0.5)
        
        # Verify 1 in_progress, 1 queue
        time.sleep(1)
        requests_before = test_get_requests(token)
        if not requests_before:
            log_error("Failed to get requests before pause")
            return False
        
        in_progress_before = sum(1 for r in requests_before if r['status'] == 'in_progress')
        queue_before = sum(1 for r in requests_before if r['status'] == 'queue')
        
        if in_progress_before != 1 or queue_before != 1:
            log_error(f"Expected 1 in_progress, 1 queue before pause. Got {in_progress_before}, {queue_before}")
            return False
        
        log_success("✓ Before pause: 1 in_progress, 1 queue")
        
        # Pause subscription
        remaining = test_pause_subscription(token)
        if remaining is None:
            log_error("Failed to pause")
            return False
        
        # Verify remaining days is around 30 (just subscribed)
        if remaining < 28 or remaining > 30:
            log_error(f"Expected ~30 remaining days, got {remaining}")
            return False
        
        log_success(f"✓ Pause computed remaining days: {remaining}")
        
        # Resume subscription
        if not test_resume_subscription(token):
            log_error("Failed to resume")
            return False
        
        # Verify auto-promotion still works after resume
        time.sleep(1)
        requests_after = test_get_requests(token)
        if not requests_after:
            log_error("Failed to get requests after resume")
            return False
        
        in_progress_after = sum(1 for r in requests_after if r['status'] == 'in_progress')
        queue_after = sum(1 for r in requests_after if r['status'] == 'queue')
        
        if in_progress_after != 1 or queue_after != 1:
            log_error(f"Expected 1 in_progress, 1 queue after resume. Got {in_progress_after}, {queue_after}")
            return False
        
        log_success("✓ After resume: 1 in_progress, 1 queue (auto-promotion still works)")
        return True
        
    except Exception as e:
        log_error(f"Pause/resume test failed: {e}")
        return False

# Main test runner
def run_all_tests():
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}DesignGit Backend API Test Suite{RESET}")
    print(f"{BLUE}Base URL: {BASE_URL}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}\n")
    
    results = {}
    
    # CRITICAL TEST FIRST
    results['Task Queue Auto-Promotion (CORE)'] = test_task_queue_auto_promotion()
    
    # Other critical tests
    results['No Subscription Request Block'] = test_no_subscription_request()
    results['Paused Subscription Request Block'] = test_paused_subscription_request()
    results['Growth Plan (2 Active Tasks)'] = test_growth_plan_two_active()
    results['Pause/Resume with Auto-Promotion'] = test_pause_resume_auto_promotion()
    
    # Admin stats test
    admin_token = test_admin_login()
    if admin_token:
        stats = test_admin_stats(admin_token)
        results['Admin Stats (MRR/ARR)'] = stats is not None
    else:
        results['Admin Stats (MRR/ARR)'] = False
    
    # Print summary
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}TEST SUMMARY{RESET}")
    print(f"{BLUE}{'='*80}{RESET}\n")
    
    passed = 0
    failed = 0
    
    for test_name, result in results.items():
        if result:
            print(f"{GREEN}✓ {test_name}{RESET}")
            passed += 1
        else:
            print(f"{RED}✗ {test_name}{RESET}")
            failed += 1
    
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}Total: {passed + failed} | Passed: {passed} | Failed: {failed}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}\n")
    
    return passed, failed

if __name__ == '__main__':
    passed, failed = run_all_tests()
    exit(0 if failed == 0 else 1)
