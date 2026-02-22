import requests
import sys

API_URL = "https://multi-brain-fx-bot.preview.emergentagent.com/api"

def test_health():
    r = requests.get(f"{API_URL}/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "healthy"
    print("✓ Health check passed")

def test_brains():
    r = requests.get(f"{API_URL}/brains")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 6, f"Expected 6 brains, got {len(data)}"
    for brain in data:
        assert "id" in brain
        assert "name" in brain
        assert "accuracy" in brain
    print(f"✓ Brains API passed - {len(data)} brains")

def test_signals():
    r = requests.get(f"{API_URL}/signals")
    assert r.status_code == 200
    data = r.json()
    pairs = [s["pair"] for s in data]
    expected = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"]
    for p in expected:
        assert p in pairs, f"Missing signal for {p}"
    print(f"✓ Signals API passed - {len(data)} signals")

def test_strategies():
    r = requests.get(f"{API_URL}/strategies")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 10, f"Expected 10 strategies, got {len(data)}"
    print(f"✓ Strategies API passed - {len(data)} strategies")

def test_performance():
    r = requests.get(f"{API_URL}/performance")
    assert r.status_code == 200
    data = r.json()
    assert "total_trades" in data
    assert "win_rate" in data
    assert "by_pair" in data
    print("✓ Performance API passed")

def test_settings():
    r = requests.get(f"{API_URL}/settings/risk")
    assert r.status_code == 200
    data = r.json()
    assert "risk_per_trade" in data
    assert "max_daily_loss" in data
    print("✓ Settings API passed")

def test_market_data():
    r = requests.get(f"{API_URL}/market")
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 6
    print(f"✓ Market data API passed - {len(data)} pairs")

def test_sentiment():
    r = requests.get(f"{API_URL}/sentiment")
    assert r.status_code == 200
    data = r.json()
    assert len(data) >= 1
    print(f"✓ Sentiment API passed")

if __name__ == "__main__":
    tests = [
        test_health,
        test_brains,
        test_signals,
        test_strategies,
        test_performance,
        test_settings,
        test_market_data,
        test_sentiment
    ]
    
    passed = 0
    failed = 0
    
    for test in tests:
        try:
            test()
            passed += 1
        except Exception as e:
            print(f"✗ {test.__name__} failed: {e}")
            failed += 1
    
    print(f"\n{'='*40}")
    print(f"Results: {passed} passed, {failed} failed")
    sys.exit(0 if failed == 0 else 1)
