#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time

class GoalSavingsAPITester:
    def __init__(self, base_url="https://goal-cash-tracker.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
        else:
            print(f"❌ {test_name} - FAILED: {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_result(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {"success": True}
            return None

        except Exception as e:
            self.log_result(name, False, f"Exception: {str(e)}")
            return None

    def setup_test_user(self):
        """Create test user and session in MongoDB"""
        print("\n🔧 Setting up test user and session...")
        
        # Generate unique identifiers
        timestamp = int(time.time())
        self.user_id = f"test-user-{timestamp}"
        self.session_token = f"test_session_{timestamp}"
        
        # MongoDB commands to create test user and session
        mongo_commands = f'''
use('test_database');
var userId = '{self.user_id}';
var sessionToken = '{self.session_token}';
db.users.insertOne({{
  id: userId,
  email: 'test.user.{timestamp}@example.com',
  name: 'Test User {timestamp}',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
}});
db.user_sessions.insertOne({{
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
}});
print('Test user and session created successfully');
'''
        
        try:
            import subprocess
            result = subprocess.run(['mongosh', '--eval', mongo_commands], 
                                  capture_output=True, text=True, timeout=30)
            
            if result.returncode == 0:
                print(f"✅ Test user created: {self.user_id}")
                print(f"✅ Session token: {self.session_token}")
                return True
            else:
                print(f"❌ MongoDB setup failed: {result.stderr}")
                return False
                
        except Exception as e:
            print(f"❌ MongoDB setup error: {str(e)}")
            return False

    def cleanup_test_data(self):
        """Clean up test data from MongoDB"""
        print("\n🧹 Cleaning up test data...")
        
        mongo_commands = f'''
use('test_database');
db.users.deleteMany({{email: /test\\.user\\./}});
db.user_sessions.deleteMany({{session_token: /test_session/}});
db.savings_goals.deleteMany({{user_id: /test-user-/}});
db.cash_deposits.deleteMany({{user_id: /test-user-/}});
db.price_history.deleteMany({{}});
print('Test data cleaned up');
'''
        
        try:
            import subprocess
            result = subprocess.run(['mongosh', '--eval', mongo_commands], 
                                  capture_output=True, text=True, timeout=30)
            if result.returncode == 0:
                print("✅ Test data cleaned up successfully")
            else:
                print(f"⚠️ Cleanup warning: {result.stderr}")
        except Exception as e:
            print(f"⚠️ Cleanup error: {str(e)}")

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test /auth/me with valid session
        user_data = self.run_test("Get current user", "GET", "auth/me", 200)
        if user_data:
            print(f"   User: {user_data.get('name')} ({user_data.get('email')})")
        
        # Test /auth/me without session (should fail)
        old_token = self.session_token
        self.session_token = None
        self.run_test("Get user without auth", "GET", "auth/me", 401)
        self.session_token = old_token
        
        # Test logout
        self.run_test("Logout", "POST", "auth/logout", 200)

    def test_goals_endpoints(self):
        """Test goals CRUD operations"""
        print("\n🎯 Testing Goals Endpoints...")
        
        # Test get goals (empty initially)
        goals = self.run_test("Get goals (empty)", "GET", "goals", 200)
        
        # Test create custom goal
        custom_goal_data = {
            "name": "Test Custom Goal",
            "target_amount": 500.00,
            "type": "custom",
            "description": "A test custom savings goal"
        }
        custom_goal = self.run_test("Create custom goal", "POST", "goals", 200, custom_goal_data)
        custom_goal_id = custom_goal.get('id') if custom_goal else None
        
        # Test create product goal
        product_goal_data = {
            "name": "Test Product Goal",
            "target_amount": 299.99,
            "type": "product",
            "product_url": "https://example.com/product",
            "description": "A test product savings goal"
        }
        product_goal = self.run_test("Create product goal", "POST", "goals", 200, product_goal_data)
        product_goal_id = product_goal.get('id') if product_goal else None
        
        # Test get specific goal
        if custom_goal_id:
            self.run_test("Get specific goal", "GET", f"goals/{custom_goal_id}", 200)
        
        # Test update goal
        if custom_goal_id:
            update_data = {
                "name": "Updated Test Goal",
                "target_amount": 600.00
            }
            self.run_test("Update goal", "PATCH", f"goals/{custom_goal_id}", 200, update_data)
        
        # Test get all goals (should have 2 now)
        goals = self.run_test("Get all goals", "GET", "goals", 200)
        if goals and len(goals) >= 2:
            print(f"   Found {len(goals)} goals as expected")
        
        return custom_goal_id, product_goal_id

    def test_deposits_endpoints(self, goal_id):
        """Test cash deposits/withdrawals"""
        print("\n💰 Testing Deposits Endpoints...")
        
        if not goal_id:
            print("⚠️ Skipping deposits tests - no valid goal ID")
            return None
        
        # Test get deposits (empty initially)
        self.run_test("Get deposits (empty)", "GET", f"deposits/{goal_id}", 200)
        
        # Test create deposit
        deposit_data = {
            "goal_id": goal_id,
            "amount": 100.00,
            "type": "deposit",
            "note": "Test deposit"
        }
        deposit = self.run_test("Create deposit", "POST", "deposits", 200, deposit_data)
        deposit_id = deposit.get('id') if deposit else None
        
        # Test create withdrawal
        withdrawal_data = {
            "goal_id": goal_id,
            "amount": 25.00,
            "type": "withdrawal",
            "note": "Test withdrawal"
        }
        self.run_test("Create withdrawal", "POST", "deposits", 200, withdrawal_data)
        
        # Test get deposits (should have 2 now)
        deposits = self.run_test("Get deposits with data", "GET", f"deposits/{goal_id}", 200)
        if deposits and len(deposits) >= 2:
            print(f"   Found {len(deposits)} transactions as expected")
        
        return deposit_id

    def test_price_endpoints(self, goal_id):
        """Test price checking and history"""
        print("\n📈 Testing Price Endpoints...")
        
        if not goal_id:
            print("⚠️ Skipping price tests - no valid goal ID")
            return
        
        # Test get price history (might be empty)
        self.run_test("Get price history", "GET", f"price-history/{goal_id}", 200)
        
        # Test price check (might fail due to invalid URL)
        self.run_test("Check product price", "POST", f"price-check/{goal_id}", 500)  # Expect failure with test URL

    def test_stats_endpoint(self):
        """Test dashboard stats"""
        print("\n📊 Testing Stats Endpoint...")
        
        stats = self.run_test("Get dashboard stats", "GET", "stats", 200)
        if stats:
            print(f"   Total saved: ${stats.get('total_saved', 0):.2f}")
            print(f"   Total target: ${stats.get('total_target', 0):.2f}")
            print(f"   Active goals: {stats.get('active_goals', 0)}")
            print(f"   Completed goals: {stats.get('completed_goals', 0)}")

    def test_delete_operations(self, goal_id, deposit_id):
        """Test delete operations"""
        print("\n🗑️ Testing Delete Operations...")
        
        # Test delete deposit
        if deposit_id:
            self.run_test("Delete deposit", "DELETE", f"deposits/{deposit_id}", 200)
        
        # Test delete goal
        if goal_id:
            self.run_test("Delete goal", "DELETE", f"goals/{goal_id}", 200)

    def test_error_cases(self):
        """Test error handling"""
        print("\n⚠️ Testing Error Cases...")
        
        # Test invalid goal ID
        self.run_test("Get non-existent goal", "GET", "goals/invalid-id", 404)
        
        # Test invalid deposit data
        invalid_deposit = {
            "goal_id": "invalid-id",
            "amount": -50.00,  # Negative amount
            "type": "deposit"
        }
        self.run_test("Create invalid deposit", "POST", "deposits", 404, invalid_deposit)

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting Goal Savings App API Tests")
        print(f"Testing against: {self.base_url}")
        
        # Setup
        if not self.setup_test_user():
            print("❌ Failed to setup test user. Exiting.")
            return False
        
        try:
            # Run test suites
            self.test_auth_endpoints()
            custom_goal_id, product_goal_id = self.test_goals_endpoints()
            deposit_id = self.test_deposits_endpoints(custom_goal_id)
            self.test_price_endpoints(product_goal_id)
            self.test_stats_endpoint()
            self.test_error_cases()
            self.test_delete_operations(custom_goal_id, deposit_id)
            
            # Print summary
            print(f"\n📊 Test Summary:")
            print(f"Tests run: {self.tests_run}")
            print(f"Tests passed: {self.tests_passed}")
            print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
            
            # Save detailed results
            results = {
                "summary": {
                    "total_tests": self.tests_run,
                    "passed_tests": self.tests_passed,
                    "success_rate": f"{(self.tests_passed/self.tests_run*100):.1f}%",
                    "timestamp": datetime.now().isoformat()
                },
                "test_results": self.test_results
            }
            
            with open('/app/backend_test_results.json', 'w') as f:
                json.dump(results, f, indent=2)
            
            return self.tests_passed == self.tests_run
            
        finally:
            # Cleanup
            self.cleanup_test_data()

def main():
    tester = GoalSavingsAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())