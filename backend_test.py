#!/usr/bin/env python3
"""
Backend API Testing for One Habit 30 Days App
Tests all critical API endpoints and business logic
"""

import requests
import json
from datetime import datetime, timedelta
import sys

# Backend URL from frontend .env
BASE_URL = "https://focushabit-3.preview.emergentagent.com/api"
TEST_DEVICE_ID = "test_device_123"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

def log_test(test_name, status, details=""):
    color = Colors.GREEN if status == "PASS" else Colors.RED if status == "FAIL" else Colors.YELLOW
    print(f"{color}[{status}]{Colors.END} {test_name}")
    if details:
        print(f"    {details}")

def log_info(message):
    print(f"{Colors.BLUE}[INFO]{Colors.END} {message}")

def test_api_health():
    """Test if API is accessible"""
    try:
        response = requests.get(f"{BASE_URL}/", timeout=10)
        if response.status_code == 200:
            log_test("API Health Check", "PASS", f"Response: {response.json()}")
            return True
        else:
            log_test("API Health Check", "FAIL", f"Status: {response.status_code}")
            return False
    except Exception as e:
        log_test("API Health Check", "FAIL", f"Error: {str(e)}")
        return False

def cleanup_test_data():
    """Clean up any existing test data"""
    log_info("Cleaning up existing test data...")
    try:
        # Get all habits for test device
        response = requests.get(f"{BASE_URL}/habits/{TEST_DEVICE_ID}")
        if response.status_code == 200:
            habits = response.json()
            for habit in habits:
                # Abandon any active habits
                if habit['status'] == 'active':
                    abandon_response = requests.put(f"{BASE_URL}/habits/{habit['id']}/abandon")
                    log_info(f"Abandoned habit: {habit['name']}")
    except Exception as e:
        log_info(f"Cleanup error (non-critical): {str(e)}")

def test_create_habit():
    """Test creating a new habit"""
    log_info("Testing habit creation...")
    
    habit_data = {
        "device_id": TEST_DEVICE_ID,
        "name": "Daily Exercise",
        "is_custom": True,
        "preset_type": None
    }
    
    try:
        response = requests.post(f"{BASE_URL}/habits", json=habit_data)
        
        if response.status_code == 200:
            habit = response.json()
            log_test("Create First Habit", "PASS", f"Created habit: {habit['name']}, ID: {habit['id']}")
            
            # Verify habit properties
            if habit['status'] == 'active' and habit['current_day'] == 1:
                log_test("Habit Properties Check", "PASS", "Status: active, Current day: 1")
            else:
                log_test("Habit Properties Check", "FAIL", f"Status: {habit['status']}, Day: {habit['current_day']}")
            
            return habit['id']
        else:
            log_test("Create First Habit", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
            return None
            
    except Exception as e:
        log_test("Create First Habit", "FAIL", f"Error: {str(e)}")
        return None

def test_create_second_habit():
    """Test creating a second habit (should fail)"""
    log_info("Testing second habit creation (should fail)...")
    
    habit_data = {
        "device_id": TEST_DEVICE_ID,
        "name": "Read Books",
        "is_custom": True,
        "preset_type": None
    }
    
    try:
        response = requests.post(f"{BASE_URL}/habits", json=habit_data)
        
        if response.status_code == 400:
            error_detail = response.json().get('detail', '')
            if "already have an active habit" in error_detail:
                log_test("One Active Habit Enforcement", "PASS", f"Correctly blocked: {error_detail}")
                return True
            else:
                log_test("One Active Habit Enforcement", "FAIL", f"Wrong error message: {error_detail}")
                return False
        else:
            log_test("One Active Habit Enforcement", "FAIL", f"Should have failed with 400, got: {response.status_code}")
            return False
            
    except Exception as e:
        log_test("One Active Habit Enforcement", "FAIL", f"Error: {str(e)}")
        return False

def test_get_active_habit():
    """Test getting active habit"""
    log_info("Testing get active habit...")
    
    try:
        response = requests.get(f"{BASE_URL}/habits/{TEST_DEVICE_ID}/active")
        
        if response.status_code == 200:
            habit = response.json()
            if habit and habit['status'] == 'active':
                log_test("Get Active Habit", "PASS", f"Found active habit: {habit['name']}")
                return habit
            elif habit is None:
                log_test("Get Active Habit", "FAIL", "No active habit found")
                return None
            else:
                log_test("Get Active Habit", "FAIL", f"Habit status: {habit['status']}")
                return None
        else:
            log_test("Get Active Habit", "FAIL", f"Status: {response.status_code}")
            return None
            
    except Exception as e:
        log_test("Get Active Habit", "FAIL", f"Error: {str(e)}")
        return None

def test_get_active_habit_nonexistent():
    """Test getting active habit for non-existent device"""
    log_info("Testing get active habit for non-existent device...")
    
    try:
        response = requests.get(f"{BASE_URL}/habits/nonexistent_device/active")
        
        if response.status_code == 200:
            habit = response.json()
            if habit is None:
                log_test("Get Active Habit (Non-existent)", "PASS", "Correctly returned null")
                return True
            else:
                log_test("Get Active Habit (Non-existent)", "FAIL", f"Should return null, got: {habit}")
                return False
        else:
            log_test("Get Active Habit (Non-existent)", "FAIL", f"Status: {response.status_code}")
            return False
            
    except Exception as e:
        log_test("Get Active Habit (Non-existent)", "FAIL", f"Error: {str(e)}")
        return False

def test_complete_day(habit_id):
    """Test completing a day"""
    log_info("Testing day completion...")
    
    today = datetime.now().date().isoformat()
    complete_data = {"date": today}
    
    try:
        response = requests.post(f"{BASE_URL}/habits/{habit_id}/complete", json=complete_data)
        
        if response.status_code == 200:
            result = response.json()
            log_test("Complete Day 1", "PASS", f"Day {result['current_day']}, Total completed: {result['total_completed']}")
            return True
        else:
            log_test("Complete Day 1", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Complete Day 1", "FAIL", f"Error: {str(e)}")
        return False

def test_complete_same_day_twice(habit_id):
    """Test completing the same day twice"""
    log_info("Testing duplicate day completion...")
    
    today = datetime.now().date().isoformat()
    complete_data = {"date": today}
    
    try:
        response = requests.post(f"{BASE_URL}/habits/{habit_id}/complete", json=complete_data)
        
        if response.status_code == 200:
            result = response.json()
            if "already marked as complete" in result.get('message', ''):
                log_test("Duplicate Day Completion", "PASS", f"Correctly detected duplicate: {result['message']}")
                return True
            else:
                log_test("Duplicate Day Completion", "FAIL", f"Should detect duplicate, got: {result['message']}")
                return False
        else:
            log_test("Duplicate Day Completion", "FAIL", f"Status: {response.status_code}")
            return False
            
    except Exception as e:
        log_test("Duplicate Day Completion", "FAIL", f"Error: {str(e)}")
        return False

def test_complete_invalid_habit():
    """Test completing day with invalid habit ID"""
    log_info("Testing completion with invalid habit ID...")
    
    today = datetime.now().date().isoformat()
    complete_data = {"date": today}
    
    try:
        response = requests.post(f"{BASE_URL}/habits/invalid_id/complete", json=complete_data)
        
        if response.status_code == 400:
            log_test("Complete Invalid Habit ID", "PASS", "Correctly rejected invalid ID")
            return True
        else:
            log_test("Complete Invalid Habit ID", "FAIL", f"Should return 400, got: {response.status_code}")
            return False
            
    except Exception as e:
        log_test("Complete Invalid Habit ID", "FAIL", f"Error: {str(e)}")
        return False

def test_get_all_habits():
    """Test getting all habits for device"""
    log_info("Testing get all habits...")
    
    try:
        response = requests.get(f"{BASE_URL}/habits/{TEST_DEVICE_ID}")
        
        if response.status_code == 200:
            habits = response.json()
            if isinstance(habits, list) and len(habits) > 0:
                log_test("Get All Habits", "PASS", f"Found {len(habits)} habits")
                return habits
            else:
                log_test("Get All Habits", "FAIL", f"Expected list with habits, got: {habits}")
                return []
        else:
            log_test("Get All Habits", "FAIL", f"Status: {response.status_code}")
            return []
            
    except Exception as e:
        log_test("Get All Habits", "FAIL", f"Error: {str(e)}")
        return []

def test_abandon_habit(habit_id):
    """Test abandoning a habit"""
    log_info("Testing habit abandonment...")
    
    try:
        response = requests.put(f"{BASE_URL}/habits/{habit_id}/abandon")
        
        if response.status_code == 200:
            result = response.json()
            log_test("Abandon Habit", "PASS", f"Message: {result['message']}")
            return True
        else:
            log_test("Abandon Habit", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Abandon Habit", "FAIL", f"Error: {str(e)}")
        return False

def test_create_habit_after_abandon():
    """Test creating new habit after abandoning previous one"""
    log_info("Testing habit creation after abandonment...")
    
    habit_data = {
        "device_id": TEST_DEVICE_ID,
        "name": "Meditation",
        "is_custom": True,
        "preset_type": None
    }
    
    try:
        response = requests.post(f"{BASE_URL}/habits", json=habit_data)
        
        if response.status_code == 200:
            habit = response.json()
            log_test("Create Habit After Abandon", "PASS", f"Created new habit: {habit['name']}")
            return habit['id']
        else:
            log_test("Create Habit After Abandon", "FAIL", f"Status: {response.status_code}, Response: {response.text}")
            return None
            
    except Exception as e:
        log_test("Create Habit After Abandon", "FAIL", f"Error: {str(e)}")
        return None

def test_30_day_completion_logic(habit_id):
    """Test 30-day completion logic by simulating multiple day completions"""
    log_info("Testing 30-day completion logic...")
    
    # Complete multiple days to test progression
    start_date = datetime.now().date()
    
    try:
        # Complete days 2-5
        for i in range(2, 6):
            test_date = (start_date + timedelta(days=i-1)).isoformat()
            complete_data = {"date": test_date}
            
            response = requests.post(f"{BASE_URL}/habits/{habit_id}/complete", json=complete_data)
            if response.status_code == 200:
                result = response.json()
                log_info(f"Completed day {i}: current_day={result['current_day']}, status={result['status']}")
            else:
                log_test("Multi-day Completion", "FAIL", f"Failed on day {i}: {response.status_code}")
                return False
        
        # Test day 30 completion (simulate)
        day_30_date = (start_date + timedelta(days=29)).isoformat()
        complete_data = {"date": day_30_date}
        
        response = requests.post(f"{BASE_URL}/habits/{habit_id}/complete", json=complete_data)
        if response.status_code == 200:
            result = response.json()
            if result['status'] == 'completed' and result['current_day'] == 30:
                log_test("30-Day Completion Logic", "PASS", f"Habit completed after 30 days: {result}")
                return True
            else:
                log_test("30-Day Completion Logic", "FAIL", f"Expected completed status and day 30, got: {result}")
                return False
        else:
            log_test("30-Day Completion Logic", "FAIL", f"Status: {response.status_code}")
            return False
            
    except Exception as e:
        log_test("30-Day Completion Logic", "FAIL", f"Error: {str(e)}")
        return False

def main():
    """Run all backend tests"""
    print(f"{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"{Colors.BLUE}One Habit 30 Days - Backend API Testing{Colors.END}")
    print(f"{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"Testing against: {BASE_URL}")
    print()
    
    # Test API health first
    if not test_api_health():
        print(f"{Colors.RED}API is not accessible. Stopping tests.{Colors.END}")
        return False
    
    print()
    
    # Clean up any existing test data
    cleanup_test_data()
    print()
    
    # Test sequence
    tests_passed = 0
    total_tests = 0
    
    # 1. Create first habit
    total_tests += 1
    habit_id = test_create_habit()
    if habit_id:
        tests_passed += 1
    
    # 2. Try to create second habit (should fail)
    total_tests += 1
    if test_create_second_habit():
        tests_passed += 1
    
    # 3. Get active habit
    total_tests += 1
    active_habit = test_get_active_habit()
    if active_habit:
        tests_passed += 1
    
    # 4. Get active habit for non-existent device
    total_tests += 1
    if test_get_active_habit_nonexistent():
        tests_passed += 1
    
    # 5. Complete day 1
    if habit_id:
        total_tests += 1
        if test_complete_day(habit_id):
            tests_passed += 1
        
        # 6. Try to complete same day twice
        total_tests += 1
        if test_complete_same_day_twice(habit_id):
            tests_passed += 1
    
    # 7. Test invalid habit ID
    total_tests += 1
    if test_complete_invalid_habit():
        tests_passed += 1
    
    # 8. Get all habits
    total_tests += 1
    if test_get_all_habits():
        tests_passed += 1
    
    # 9. Test 30-day completion logic
    if habit_id:
        total_tests += 1
        if test_30_day_completion_logic(habit_id):
            tests_passed += 1
    
    # 10. Abandon habit
    if habit_id:
        total_tests += 1
        if test_abandon_habit(habit_id):
            tests_passed += 1
        
        # 11. Create new habit after abandon
        total_tests += 1
        new_habit_id = test_create_habit_after_abandon()
        if new_habit_id:
            tests_passed += 1
    
    print()
    print(f"{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"{Colors.BLUE}Test Summary{Colors.END}")
    print(f"{Colors.BLUE}{'='*60}{Colors.END}")
    
    success_rate = (tests_passed / total_tests) * 100 if total_tests > 0 else 0
    color = Colors.GREEN if success_rate >= 80 else Colors.YELLOW if success_rate >= 60 else Colors.RED
    
    print(f"Tests Passed: {color}{tests_passed}/{total_tests} ({success_rate:.1f}%){Colors.END}")
    
    if success_rate >= 80:
        print(f"{Colors.GREEN}✅ Backend API is working well!{Colors.END}")
        return True
    else:
        print(f"{Colors.RED}❌ Backend API has critical issues that need attention.{Colors.END}")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)