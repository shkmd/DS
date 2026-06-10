#!/usr/bin/env python3
"""
Test additional endpoints: comments, revision, approve, deliver
"""

import requests
import time

BASE_URL = "https://design-subscribe.preview.emergentagent.com/api"

GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def log_test(name):
    print(f"\n{BLUE}TEST: {name}{RESET}")

def log_success(msg):
    print(f"{GREEN}✓ {msg}{RESET}")

def log_error(msg):
    print(f"{RED}✗ {msg}{RESET}")

def log_info(msg):
    print(f"{YELLOW}ℹ {msg}{RESET}")

# Create test user and request
email = f"test_{int(time.time())}@example.com"

# Signup
resp = requests.post(f"{BASE_URL}/auth/signup", json={
    'email': email,
    'password': 'test123',
    'name': 'Test User'
})
token = resp.json()['token']
log_success(f"Created user: {email}")

# Subscribe
resp = requests.post(f"{BASE_URL}/subscribe", 
    headers={'Authorization': f'Bearer {token}'},
    json={'plan': 'starter'})
log_success("Subscribed to starter plan")

# Create request
resp = requests.post(f"{BASE_URL}/requests",
    headers={'Authorization': f'Bearer {token}'},
    json={
        'title': 'Test Request',
        'category': 'Design',
        'description': 'Test description'
    })
request_id = resp.json()['request']['_id']
log_success(f"Created request: {request_id[:20]}...")

# Test 1: Add Comment
log_test("Add Comment")
resp = requests.post(f"{BASE_URL}/requests/{request_id}/comment",
    headers={'Authorization': f'Bearer {token}'},
    json={'message': 'This is a test comment'})

if resp.status_code == 200 and 'comment' in resp.json():
    log_success("Comment added successfully")
else:
    log_error(f"Comment failed: {resp.status_code} - {resp.text}")

# Login as admin
resp = requests.post(f"{BASE_URL}/auth/login", json={
    'email': 'admin@designgit.com',
    'password': 'admin123'
})
admin_token = resp.json()['token']
log_success("Admin logged in")

# Test 2: Admin Deliver
log_test("Admin Deliver")
resp = requests.post(f"{BASE_URL}/admin/requests/{request_id}/deliver",
    headers={'Authorization': f'Bearer {admin_token}'},
    json={
        'files': ['https://example.com/design.png'],
        'note': 'Here is your design'
    })

if resp.status_code == 200 and resp.json().get('ok'):
    log_success("Request delivered successfully")
else:
    log_error(f"Deliver failed: {resp.status_code} - {resp.text}")

# Verify status changed to delivered
resp = requests.get(f"{BASE_URL}/requests",
    headers={'Authorization': f'Bearer {token}'})
requests_list = resp.json()['requests']
delivered_req = next((r for r in requests_list if r['_id'] == request_id), None)
if delivered_req and delivered_req['status'] == 'delivered':
    log_success(f"Request status is 'delivered'")
else:
    log_error(f"Request status is not 'delivered': {delivered_req['status'] if delivered_req else 'not found'}")

# Test 3: Request Revision (client)
log_test("Request Revision")
resp = requests.post(f"{BASE_URL}/requests/{request_id}/revision",
    headers={'Authorization': f'Bearer {token}'})

if resp.status_code == 200 and resp.json().get('ok'):
    log_success("Revision requested successfully")
else:
    log_error(f"Revision failed: {resp.status_code} - {resp.text}")

# Verify status changed back to in_progress
time.sleep(0.5)
resp = requests.get(f"{BASE_URL}/requests",
    headers={'Authorization': f'Bearer {token}'})
requests_list = resp.json()['requests']
revised_req = next((r for r in requests_list if r['_id'] == request_id), None)
if revised_req and revised_req['status'] == 'in_progress':
    log_success(f"Request status is 'in_progress' after revision")
else:
    log_error(f"Request status is not 'in_progress': {revised_req['status'] if revised_req else 'not found'}")

# Test 4: Admin update status to delivered again
log_test("Admin Update Status to Delivered")
resp = requests.post(f"{BASE_URL}/admin/requests/{request_id}/status",
    headers={'Authorization': f'Bearer {admin_token}'},
    json={'status': 'delivered'})

if resp.status_code == 200 and resp.json().get('ok'):
    log_success("Status updated to delivered")
else:
    log_error(f"Status update failed: {resp.status_code} - {resp.text}")

# Test 5: Approve Request (client)
log_test("Approve Request")
resp = requests.post(f"{BASE_URL}/requests/{request_id}/approve",
    headers={'Authorization': f'Bearer {token}'})

if resp.status_code == 200 and resp.json().get('ok'):
    log_success("Request approved successfully")
else:
    log_error(f"Approve failed: {resp.status_code} - {resp.text}")

# Verify status changed to completed
time.sleep(0.5)
resp = requests.get(f"{BASE_URL}/requests",
    headers={'Authorization': f'Bearer {token}'})
requests_list = resp.json()['requests']
completed_req = next((r for r in requests_list if r['_id'] == request_id), None)
if completed_req and completed_req['status'] == 'completed':
    log_success(f"Request status is 'completed' after approval")
else:
    log_error(f"Request status is not 'completed': {completed_req['status'] if completed_req else 'not found'}")

print(f"\n{GREEN}All additional endpoint tests completed!{RESET}\n")
