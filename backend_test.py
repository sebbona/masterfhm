import requests
import json
import sys
from datetime import datetime
import time

class MT4TradingBotTester:
    def __init__(self, base_url="https://algo-trading-mt4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.passed_tests = []
        
    def run_test(self, name, method, endpoint, expected_status=200, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        if headers is None:
            headers = {'Content-Type': 'application/json'}
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                self.passed_tests.append(name)
                print(f"✅ PASSED - Status: {response.status_code}")
                
                # Print response preview for important endpoints
                if method == 'GET' and response.status_code == 200:
                    try:
                        resp_json = response.json()
                        if isinstance(resp_json, list):
                            print(f"   Response: List with {len(resp_json)} items")
                        elif isinstance(resp_json, dict):
                            print(f"   Response keys: {list(resp_json.keys())}")
                    except:
                        print(f"   Response: {response.text[:100]}...")
                        
                return True, response.json() if response.text else {}
            else:
                self.failed_tests.append(f"{name} - Expected {expected_status}, got {response.status_code}")
                print(f"❌ FAILED - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                return False, {}
                
        except requests.exceptions.RequestException as e:
            self.failed_tests.append(f"{name} - Network error: {str(e)}")
            print(f"❌ FAILED - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            self.failed_tests.append(f"{name} - Error: {str(e)}")
            print(f"❌ FAILED - Error: {str(e)}")
            return False, {}

    def test_basic_endpoints(self):
        """Test basic API endpoints"""
        print("\n" + "="*50)
        print("🚀 TESTING BASIC ENDPOINTS")
        print("="*50)
        
        # Test health check
        self.run_test("Health Check", "GET", "health")
        
        # Test root endpoint
        self.run_test("Root Endpoint", "GET", "")
        
    def test_market_data(self):
        """Test market data endpoints"""
        print("\n" + "="*50)
        print("📊 TESTING MARKET DATA")
        print("="*50)
        
        # Test market prices
        success, prices_data = self.run_test("Market Prices", "GET", "market/prices")
        if success and prices_data:
            print(f"   Found {len(prices_data)} symbols")
            symbols = [p.get('symbol') for p in prices_data]
            expected_symbols = ["EURUSD", "USDCHF", "GBPUSD", "USDJPY", "BTCUSD", "XAUUSD"]
            missing = [s for s in expected_symbols if s not in symbols]
            if missing:
                print(f"   ⚠️  Missing symbols: {missing}")
            else:
                print("   ✅ All 6 expected symbols present")
        
        # Test candle data for each symbol
        symbols_to_test = ["EURUSD", "GBPUSD", "BTCUSD"]
        for symbol in symbols_to_test:
            success, candles = self.run_test(f"Candles {symbol}", "GET", f"market/candles/{symbol}")
            if success and candles:
                print(f"   {symbol} candles: {len(candles)} records")
                
        # Test invalid symbol
        self.run_test("Invalid Symbol", "GET", "market/candles/INVALID", expected_status=404)

    def test_strategies(self):
        """Test strategy management"""
        print("\n" + "="*50)
        print("🧠 TESTING STRATEGIES")
        print("="*50)
        
        # Get strategies
        success, strategies = self.run_test("Get Strategies", "GET", "strategies")
        if success and strategies:
            print(f"   Found {len(strategies)} strategies")
            if len(strategies) >= 10:
                print("   ✅ Expected 10 strategies present")
                strategy_id = strategies[0].get('id')
                
                # Test strategy toggle
                self.run_test("Toggle Strategy", "POST", f"strategies/{strategy_id}/toggle")
                
                # Test strategy update
                update_data = {"risk_percent": 1.5}
                self.run_test("Update Strategy", "PUT", f"strategies/{strategy_id}", data=update_data)
            else:
                print(f"   ⚠️  Expected 10 strategies, found {len(strategies)}")

    def test_signals_and_trades(self):
        """Test signal generation and trade execution"""
        print("\n" + "="*50)
        print("⚡ TESTING SIGNALS & TRADES")
        print("="*50)
        
        # Generate signals
        print("Generating signals (may take a few seconds)...")
        success, new_signals = self.run_test("Generate Signals", "POST", "signals/generate")
        time.sleep(2)  # Allow time for signal processing
        
        # Get signals
        success, signals = self.run_test("Get Signals", "GET", "signals")
        if success and signals:
            print(f"   Found {len(signals)} signals")
            
            if len(signals) > 0:
                signal_id = signals[0].get('id')
                # Test trade creation from signal
                success, trade = self.run_test("Create Trade from Signal", "POST", f"trades?signal_id={signal_id}")
                if success and trade:
                    trade_id = trade.get('id')
                    print(f"   Created trade: {trade_id}")
                    
                    # Test close trade
                    self.run_test("Close Trade", "POST", f"trades/{trade_id}/close")
        
        # Get all trades
        self.run_test("Get All Trades", "GET", "trades")
        
        # Get open trades only
        self.run_test("Get Open Trades", "GET", "trades?status=OPEN")

    def test_account_management(self):
        """Test account endpoints"""
        print("\n" + "="*50)
        print("💰 TESTING ACCOUNT MANAGEMENT")
        print("="*50)
        
        # Test account info
        success, account = self.run_test("Get Account Info", "GET", "account")
        if success and account:
            print(f"   Balance: ${account.get('balance', 0):,.2f}")
            print(f"   Equity: ${account.get('equity', 0):,.2f}")
            print(f"   Total Trades: {account.get('total_trades', 0)}")

    def test_mt4_integration(self):
        """Test MT4 integration endpoints"""
        print("\n" + "="*50)
        print("🔌 TESTING MT4 INTEGRATION")
        print("="*50)
        
        # Get MT4 config
        self.run_test("Get MT4 Config", "GET", "mt4/config")
        
        # Test connect
        success, connect_result = self.run_test("Connect MT4", "POST", "mt4/connect")
        if success:
            print("   ✅ MT4 connection simulation successful")
        
        # Test disconnect
        self.run_test("Disconnect MT4", "POST", "mt4/disconnect")

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🤖 MT4 ALGORITHMIC TRADING BOT - API TESTING")
        print("=" * 60)
        print(f"Testing API: {self.api_url}")
        print("=" * 60)
        
        # Run test suites
        self.test_basic_endpoints()
        self.test_market_data()
        self.test_strategies()
        self.test_account_management()
        self.test_mt4_integration()
        self.test_signals_and_trades()
        
        # Print summary
        print("\n" + "="*60)
        print("📊 TEST SUMMARY")
        print("="*60)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ FAILED TESTS:")
            for failed in self.failed_tests:
                print(f"   • {failed}")
                
        if self.passed_tests:
            print(f"\n✅ PASSED TESTS:")
            for passed in self.passed_tests[:10]:  # Show first 10
                print(f"   • {passed}")
            if len(self.passed_tests) > 10:
                print(f"   ... and {len(self.passed_tests) - 10} more")
        
        return self.tests_passed, self.tests_run, self.failed_tests

def main():
    """Main test execution"""
    tester = MT4TradingBotTester()
    passed, total, failures = tester.run_all_tests()
    
    # Exit with appropriate code
    return 0 if passed == total else 1

if __name__ == "__main__":
    sys.exit(main())