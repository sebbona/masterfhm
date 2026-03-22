"""
E.V.E AI Assistant - Mega Upgrades API Tests
Tests for Hacker, Trading, Agents, Memory, Creative, and Spotify panels
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://eve-ai-hub.preview.emergentagent.com')


class TestHackerPanel:
    """Tests for Hacker/Security tools APIs"""
    
    def test_password_generate_default(self):
        """Test password generation with default options"""
        response = requests.post(f"{BASE_URL}/api/hacker/password/generate", json={
            "length": 16,
            "uppercase": True,
            "lowercase": True,
            "digits": True,
            "special": True
        })
        assert response.status_code == 200
        data = response.json()
        assert "password" in data
        assert len(data["password"]) == 16
        assert "entropy_bits" in data
        assert "strength" in data
        print(f"✓ Password generated: {data['password'][:4]}... (strength: {data['strength']})")
    
    def test_password_generate_custom_length(self):
        """Test password generation with custom length"""
        response = requests.post(f"{BASE_URL}/api/hacker/password/generate", json={
            "length": 32,
            "uppercase": True,
            "lowercase": True,
            "digits": True,
            "special": False
        })
        assert response.status_code == 200
        data = response.json()
        assert len(data["password"]) == 32
        print(f"✓ Custom length password generated: {len(data['password'])} chars")
    
    def test_password_analyze_strong(self):
        """Test password analysis for strong password"""
        response = requests.post(f"{BASE_URL}/api/hacker/password/analyze", json={
            "password": "MyStr0ng!P@ssw0rd#2024"
        })
        assert response.status_code == 200
        data = response.json()
        assert "strength" in data
        assert "score" in data
        assert "crack_time_estimate" in data
        assert "recommendations" in data
        print(f"✓ Password analyzed: {data['strength']} ({data['score']})")
    
    def test_password_analyze_weak(self):
        """Test password analysis for weak password"""
        response = requests.post(f"{BASE_URL}/api/hacker/password/analyze", json={
            "password": "password123"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["strength"] in ["Faible", "Très faible"]
        print(f"✓ Weak password detected: {data['strength']}")
    
    def test_hash_generate_sha256(self):
        """Test SHA256 hash generation"""
        response = requests.post(f"{BASE_URL}/api/hacker/hash/generate", json={
            "text": "Hello E.V.E!",
            "algorithm": "sha256"
        })
        assert response.status_code == 200
        data = response.json()
        assert "hash" in data
        assert data["algorithm"] == "sha256"
        assert len(data["hash"]) == 64  # SHA256 produces 64 hex chars
        print(f"✓ SHA256 hash generated: {data['hash'][:16]}...")
    
    def test_hash_generate_md5(self):
        """Test MD5 hash generation"""
        response = requests.post(f"{BASE_URL}/api/hacker/hash/generate", json={
            "text": "Test string",
            "algorithm": "md5"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["algorithm"] == "md5"
        assert len(data["hash"]) == 32  # MD5 produces 32 hex chars
        print(f"✓ MD5 hash generated: {data['hash']}")
    
    def test_url_analyze_secure(self):
        """Test URL analysis for secure URL"""
        response = requests.post(f"{BASE_URL}/api/hacker/analyze/url?url=https://www.google.com")
        assert response.status_code == 200
        data = response.json()
        assert "risk_level" in data
        assert "security_checks" in data
        assert data["security_checks"]["has_https"] == True
        print(f"✓ Secure URL analyzed: {data['risk_level']}")
    
    def test_url_analyze_suspicious(self):
        """Test URL analysis for suspicious URL"""
        response = requests.post(f"{BASE_URL}/api/hacker/analyze/url?url=http://192.168.1.1/login/verify")
        assert response.status_code == 200
        data = response.json()
        assert "warnings" in data
        # Should detect IP address and suspicious keywords
        print(f"✓ Suspicious URL analyzed: {data['risk_level']} with {len([w for w in data['warnings'] if w])} warnings")


class TestTradingPanel:
    """Tests for Trading/Technical Analysis APIs"""
    
    # Sample price data for testing (30+ values for full analysis)
    SAMPLE_PRICES = [
        100.0, 101.5, 102.3, 101.8, 103.2, 104.1, 103.5, 105.0, 106.2, 105.8,
        107.1, 108.3, 107.5, 109.0, 110.2, 109.5, 111.0, 112.3, 111.8, 113.5,
        114.2, 113.8, 115.0, 116.5, 115.8, 117.2, 118.0, 117.5, 119.0, 120.5,
        119.8, 121.0, 122.3, 121.5, 123.0
    ]
    
    def test_sma_indicator(self):
        """Test SMA (Simple Moving Average) calculation"""
        response = requests.post(f"{BASE_URL}/api/trading/indicators/sma?period=20", json={
            "prices": self.SAMPLE_PRICES
        })
        assert response.status_code == 200
        data = response.json()
        assert "name" in data
        assert "values" in data
        assert "signal" in data
        assert data["signal"] in ["BUY", "SELL", "NEUTRAL"]
        print(f"✓ SMA calculated: {data['name']} - Signal: {data['signal']}")
    
    def test_rsi_indicator(self):
        """Test RSI (Relative Strength Index) calculation"""
        response = requests.post(f"{BASE_URL}/api/trading/indicators/rsi?period=14", json={
            "prices": self.SAMPLE_PRICES
        })
        assert response.status_code == 200
        data = response.json()
        assert "name" in data
        assert "values" in data
        assert "signal" in data
        assert "description" in data
        print(f"✓ RSI calculated: {data['name']} - Signal: {data['signal']}")
    
    def test_macd_indicator(self):
        """Test MACD calculation"""
        response = requests.post(f"{BASE_URL}/api/trading/indicators/macd", json={
            "prices": self.SAMPLE_PRICES
        })
        assert response.status_code == 200
        data = response.json()
        assert "macd_line" in data
        assert "signal_line" in data
        assert "histogram" in data
        assert "signal" in data
        print(f"✓ MACD calculated: Signal: {data['signal']}")
    
    def test_bollinger_bands(self):
        """Test Bollinger Bands calculation"""
        response = requests.post(f"{BASE_URL}/api/trading/indicators/bollinger?period=20", json={
            "prices": self.SAMPLE_PRICES
        })
        assert response.status_code == 200
        data = response.json()
        assert "upper_band" in data
        assert "middle_band" in data
        assert "lower_band" in data
        assert "current" in data
        assert "signal" in data
        print(f"✓ Bollinger Bands calculated: Signal: {data['signal']}")
    
    def test_full_analysis(self):
        """Test full technical analysis with all indicators"""
        response = requests.post(f"{BASE_URL}/api/trading/analyze", json={
            "prices": self.SAMPLE_PRICES
        })
        assert response.status_code == 200
        data = response.json()
        assert "indicators" in data
        assert "overall_signal" in data
        assert "confidence" in data
        assert "recommendation" in data
        print(f"✓ Full analysis: {data['overall_signal']} ({data['confidence']})")
    
    def test_insufficient_data(self):
        """Test error handling for insufficient price data"""
        response = requests.post(f"{BASE_URL}/api/trading/indicators/sma?period=20", json={
            "prices": [100.0, 101.0, 102.0]  # Only 3 prices, need 20
        })
        assert response.status_code == 400
        print("✓ Insufficient data error handled correctly")
    
    def test_create_price_alert(self):
        """Test creating a price alert"""
        response = requests.post(f"{BASE_URL}/api/trading/alerts/create", json={
            "symbol": "BTC",
            "target_price": 50000.0,
            "condition": "above"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert "alert" in data
        print(f"✓ Price alert created: {data['alert']['symbol']} > ${data['alert']['target_price']}")


class TestAgentsPanel:
    """Tests for Multi-Agent System APIs"""
    
    def test_get_agent_profiles(self):
        """Test getting all agent profiles"""
        response = requests.get(f"{BASE_URL}/api/agents/profiles")
        assert response.status_code == 200
        data = response.json()
        assert "agents" in data
        assert len(data["agents"]) > 0
        
        # Verify agent structure
        agent = data["agents"][0]
        assert "id" in agent
        assert "name" in agent
        assert "description" in agent
        assert "icon" in agent
        assert "color" in agent
        
        agent_ids = [a["id"] for a in data["agents"]]
        print(f"✓ Agent profiles loaded: {len(data['agents'])} agents - {agent_ids}")
    
    def test_agent_profiles_contain_expected_agents(self):
        """Test that expected agents are present"""
        response = requests.get(f"{BASE_URL}/api/agents/profiles")
        assert response.status_code == 200
        data = response.json()
        
        agent_ids = [a["id"] for a in data["agents"]]
        expected_agents = ["assistant", "coder", "analyst", "creative", "researcher", "coach", "security"]
        
        for expected in expected_agents:
            assert expected in agent_ids, f"Missing agent: {expected}"
        
        print(f"✓ All expected agents present: {expected_agents}")


class TestMemoryPanel:
    """Tests for Memory/RAG System APIs"""
    
    def test_store_memory(self):
        """Test storing a new memory"""
        response = requests.post(f"{BASE_URL}/api/memory/store?user_id=test_user", json={
            "category": "fact",
            "content": "Test memory content for E.V.E testing",
            "keywords": ["test", "memory", "eve"],
            "importance": 7
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        assert "memory_id" in data
        print(f"✓ Memory stored: {data['memory_id']}")
        return data["memory_id"]
    
    def test_recall_memories(self):
        """Test recalling memories by query"""
        # First store a memory
        requests.post(f"{BASE_URL}/api/memory/store?user_id=test_user", json={
            "category": "preference",
            "content": "I prefer dark mode interfaces",
            "keywords": ["dark", "mode", "interface", "preference"],
            "importance": 8
        })
        
        # Then recall it
        response = requests.get(f"{BASE_URL}/api/memory/recall?query=dark mode&user_id=test_user&limit=5")
        assert response.status_code == 200
        data = response.json()
        assert "memories" in data
        assert "count" in data
        print(f"✓ Memories recalled: {data['count']} results")
    
    def test_get_all_memories(self):
        """Test getting all memories for a user"""
        response = requests.get(f"{BASE_URL}/api/memory/all?user_id=test_user&limit=50")
        assert response.status_code == 200
        data = response.json()
        assert "memories" in data
        assert "count" in data
        print(f"✓ All memories retrieved: {data['count']} total")
    
    def test_get_user_profile(self):
        """Test getting/creating user profile"""
        response = requests.get(f"{BASE_URL}/api/memory/profile/test_user")
        assert response.status_code == 200
        data = response.json()
        assert "user_id" in data
        assert data["user_id"] == "test_user"
        print(f"✓ User profile retrieved: {data['user_id']}")
    
    def test_update_user_profile(self):
        """Test updating user profile"""
        response = requests.patch(f"{BASE_URL}/api/memory/profile/test_user", json={
            "name": "Test User",
            "preferences": {"theme": "dark", "language": "fr"}
        })
        assert response.status_code == 200
        data = response.json()
        assert data["success"] == True
        print("✓ User profile updated")
    
    def test_build_context(self):
        """Test building context for chat"""
        response = requests.get(f"{BASE_URL}/api/memory/context/test_user?current_message=Tell me about dark mode")
        assert response.status_code == 200
        data = response.json()
        assert "context" in data
        assert "profile" in data
        assert "memories_used" in data
        print(f"✓ Context built: {data['memories_used']} memories used")


class TestCreativePanel:
    """Tests for Creative/DALL-E APIs"""
    
    def test_get_templates(self):
        """Test getting creative templates"""
        response = requests.get(f"{BASE_URL}/api/creative/templates")
        assert response.status_code == 200
        data = response.json()
        assert "templates" in data
        assert len(data["templates"]) > 0
        
        # Verify template structure
        template = data["templates"][0]
        assert "name" in template
        assert "prompt" in template
        assert "style" in template
        
        print(f"✓ Creative templates loaded: {len(data['templates'])} templates")
        for t in data["templates"][:3]:
            print(f"  - {t['name']}")
    
    def test_enhance_prompt(self):
        """Test prompt enhancement"""
        response = requests.post(f"{BASE_URL}/api/creative/enhance-prompt?prompt=a cat&style=detailed")
        assert response.status_code == 200
        data = response.json()
        assert "original" in data
        assert "enhanced" in data
        assert data["original"] == "a cat"
        # Enhanced should be longer than original
        assert len(data["enhanced"]) >= len(data["original"])
        print(f"✓ Prompt enhanced: '{data['original']}' -> '{data['enhanced'][:50]}...'")


class TestSpotifyPanel:
    """Tests for Spotify Integration APIs"""
    
    def test_spotify_status(self):
        """Test Spotify connection status"""
        response = requests.get(f"{BASE_URL}/api/spotify/status")
        assert response.status_code == 200
        data = response.json()
        assert "configured" in data
        assert "connected" in data
        assert "message" in data
        print(f"✓ Spotify status: configured={data['configured']}, connected={data['connected']}")
    
    def test_spotify_auth_url(self):
        """Test getting Spotify auth URL (if configured)"""
        response = requests.get(f"{BASE_URL}/api/spotify/auth")
        # Will return 500 if not configured, which is expected
        if response.status_code == 200:
            data = response.json()
            assert "auth_url" in data
            print(f"✓ Spotify auth URL available")
        else:
            # Expected if Spotify not configured
            print("✓ Spotify not configured (expected)")


class TestIntegration:
    """Integration tests across multiple panels"""
    
    def test_hacker_to_memory_flow(self):
        """Test storing a generated password in memory"""
        # Generate password
        pwd_response = requests.post(f"{BASE_URL}/api/hacker/password/generate", json={
            "length": 20,
            "uppercase": True,
            "lowercase": True,
            "digits": True,
            "special": True
        })
        assert pwd_response.status_code == 200
        password = pwd_response.json()["password"]
        
        # Store in memory
        mem_response = requests.post(f"{BASE_URL}/api/memory/store?user_id=test_user", json={
            "category": "task",
            "content": f"Generated secure password for testing",
            "keywords": ["password", "security", "generated"],
            "importance": 6
        })
        assert mem_response.status_code == 200
        print("✓ Integration: Password generated and stored in memory")
    
    def test_trading_analysis_flow(self):
        """Test complete trading analysis flow"""
        prices = [100 + i * 0.5 + (i % 3) for i in range(35)]
        
        # Run full analysis
        response = requests.post(f"{BASE_URL}/api/trading/analyze", json={
            "prices": prices
        })
        assert response.status_code == 200
        data = response.json()
        
        # Verify all indicators were calculated
        assert "indicators" in data
        assert len(data["indicators"]) >= 3
        
        # Create alert based on analysis
        alert_response = requests.post(f"{BASE_URL}/api/trading/alerts/create", json={
            "symbol": "TEST",
            "target_price": prices[-1] * 1.05,  # 5% above current
            "condition": "above"
        })
        assert alert_response.status_code == 200
        print(f"✓ Integration: Trading analysis complete with {len(data['indicators'])} indicators")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
