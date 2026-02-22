#!/usr/bin/env python3
"""
Backend API Testing for MT4 Six Brain Trading System
Tests all endpoints: brains, signals, strategies, performance, settings
"""

import requests
import sys
import json
from datetime import datetime

class MT4SystemTester:
    def __init__(self, base_url="https://multi-brain-fx-bot.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.trading_pairs = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"]

    def run_test(self, name, method, endpoint, expected_status=200, data=None, validate_response=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    print(f"✅ Status: {response.status_code}")
                    
                    # Run custom validation if provided
                    if validate_response:
                        validation_result = validate_response(response_data)
                        if not validation_result:
                            success = False
                            print(f"❌ Response validation failed")
                        else:
                            print(f"✅ Response validation passed")
                    
                    if success:
                        self.tests_passed += 1
                    
                    return success, response_data
                    
                except json.JSONDecodeError as e:
                    print(f"❌ Invalid JSON response: {e}")
                    return False, {}
            else:
                print(f"❌ Status {response.status_code}, expected {expected_status}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Request timeout after 10 seconds")
            return False, {}
        except requests.exceptions.ConnectionError:
            print(f"❌ Connection error - server may be down")
            return False, {}
        except Exception as e:
            print(f"❌ Error: {str(e)}")
            return False, {}

    def validate_brains_response(self, data):
        """Validate brains endpoint response"""
        if not isinstance(data, list):
            print(f"   Expected list, got {type(data)}")
            return False
        
        if len(data) != 6:
            print(f"   Expected 6 brains, got {len(data)}")
            return False
        
        for i, brain in enumerate(data):
            required_fields = ['id', 'name', 'accuracy', 'signals_today']
            for field in required_fields:
                if field not in brain:
                    print(f"   Brain {i+1} missing field: {field}")
                    return False
        
        print(f"   Found {len(data)} brains with required fields")
        return True

    def validate_signals_response(self, data):
        """Validate signals endpoint response"""
        if not isinstance(data, list):
            print(f"   Expected list, got {type(data)}")
            return False
        
        if len(data) == 0:
            print(f"   Warning: No signals found")
            return True
        
        # Check if we have signals for the expected pairs
        signal_pairs = [s.get('pair') for s in data if s.get('pair')]
        print(f"   Found signals for pairs: {signal_pairs}")
        
        for signal in data:
            required_fields = ['pair', 'signal', 'confidence', 'price']
            for field in required_fields:
                if field not in signal:
                    print(f"   Signal missing field: {field}")
                    return False
        
        return True

    def validate_strategies_response(self, data):
        """Validate strategies endpoint response"""
        if not isinstance(data, list):
            print(f"   Expected list, got {type(data)}")
            return False
        
        if len(data) != 10:
            print(f"   Expected 10 strategies, got {len(data)}")
            return False
        
        for strategy in data:
            required_fields = ['name', 'style', 'accuracy']
            for field in required_fields:
                if field not in strategy:
                    print(f"   Strategy missing field: {field}")
                    return False
        
        print(f"   Found {len(data)} strategies with required fields")
        return True

    def validate_performance_response(self, data):
        """Validate performance endpoint response"""
        required_fields = ['total_trades', 'win_rate', 'total_profit', 'by_pair']
        for field in required_fields:
            if field not in data:
                print(f"   Performance missing field: {field}")
                return False
        
        # Check if by_pair contains expected pairs
        if 'by_pair' in data:
            pair_keys = list(data['by_pair'].keys())
            print(f"   Performance data for pairs: {pair_keys}")
        
        return True

    def validate_risk_settings_response(self, data):
        """Validate risk settings endpoint response"""
        required_fields = ['risk_per_trade', 'max_daily_loss', 'max_open_trades']
        for field in required_fields:
            if field not in data:
                print(f"   Risk settings missing field: {field}")
                return False
        
        return True

    def test_health_check(self):
        """Test health endpoint"""
        return self.run_test("Health Check", "GET", "health")

    def test_brains_endpoint(self):
        """Test brains endpoint"""
        return self.run_test(
            "Six Brains Status", 
            "GET", 
            "brains", 
            validate_response=self.validate_brains_response
        )

    def test_signals_endpoint(self):
        """Test signals endpoint"""
        return self.run_test(
            "All Trading Signals", 
            "GET", 
            "signals", 
            validate_response=self.validate_signals_response
        )

    def test_strategies_endpoint(self):
        """Test strategies endpoint"""
        return self.run_test(
            "Trading Strategies", 
            "GET", 
            "strategies", 
            validate_response=self.validate_strategies_response
        )

    def test_performance_endpoint(self):
        """Test performance endpoint"""
        return self.run_test(
            "Trading Performance", 
            "GET", 
            "performance", 
            validate_response=self.validate_performance_response
        )

    def test_risk_settings_endpoint(self):
        """Test risk settings endpoint"""
        success, data = self.run_test(
            "Risk Settings (GET)", 
            "GET", 
            "settings/risk", 
            validate_response=self.validate_risk_settings_response
        )
        
        if success:
            # Test updating risk settings
            update_data = {
                "risk_per_trade": 1.5,
                "max_daily_loss": 3.0
            }
            return self.run_test(
                "Risk Settings (PATCH)", 
                "PATCH", 
                "settings/risk", 
                data=update_data,
                validate_response=self.validate_risk_settings_response
            )
        
        return success, data

    def test_market_data_endpoint(self):
        """Test market data endpoint"""
        return self.run_test("Market Data", "GET", "market")

    def test_sentiment_endpoint(self):
        """Test sentiment analysis endpoint"""
        return self.run_test("Sentiment Analysis", "GET", "sentiment")

    def test_mt4_status_endpoint(self):
        """Test MT4 status endpoint"""
        return self.run_test("MT4 Status", "GET", "mt4/status")

    def test_individual_pair_signals(self):
        """Test individual pair signal endpoints"""
        success_count = 0
        for pair in self.trading_pairs:
            success, _ = self.run_test(
                f"{pair} Signal", 
                "GET", 
                f"signals/{pair}",
                expected_status=200  # May return 404 if no signal exists
            )
            if success:
                success_count += 1
        
        print(f"\n📊 Individual pair signals: {success_count}/{len(self.trading_pairs)} pairs have signals")
        return success_count > 0, {}

def main():
    print("🚀 Starting MT4 Six Brain Trading System API Tests")
    print("=" * 60)
    
    tester = MT4SystemTester()
    
    # Core system tests
    test_results = {}
    
    # Test health check first
    success, _ = tester.test_health_check()
    test_results['health'] = success
    
    # Test main endpoints
    success, _ = tester.test_brains_endpoint()
    test_results['brains'] = success
    
    success, _ = tester.test_signals_endpoint()
    test_results['signals'] = success
    
    success, _ = tester.test_strategies_endpoint()
    test_results['strategies'] = success
    
    success, _ = tester.test_performance_endpoint()
    test_results['performance'] = success
    
    success, _ = tester.test_risk_settings_endpoint()
    test_results['settings'] = success
    
    # Additional endpoints
    success, _ = tester.test_market_data_endpoint()
    test_results['market_data'] = success
    
    success, _ = tester.test_sentiment_endpoint()
    test_results['sentiment'] = success
    
    success, _ = tester.test_mt4_status_endpoint()
    test_results['mt4_status'] = success
    
    success, _ = tester.test_individual_pair_signals()
    test_results['individual_signals'] = success
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 FINAL RESULTS: {tester.tests_passed}/{tester.tests_run} tests passed")
    print("=" * 60)
    
    for endpoint, success in test_results.items():
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{endpoint:20} : {status}")
    
    print("\n🎯 API Endpoints Summary:")
    print(f"   ✅ Working: {sum(1 for v in test_results.values() if v)}")
    print(f"   ❌ Failing: {sum(1 for v in test_results.values() if not v)}")
    
    # Return exit code
    return 0 if tester.tests_passed >= (tester.tests_run * 0.8) else 1

if __name__ == "__main__":
    sys.exit(main())