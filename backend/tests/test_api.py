"""
E.V.E Backend API Tests - Session and Chat Endpoints
"""
import pytest
import requests
import os
import uuid
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestHealthAndRoot:
    """Test basic API health"""
    
    def test_api_root(self, api_client):
        """Test API root endpoint returns E.V.E message"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "E.V.E" in data["message"]


class TestSessionManagement:
    """Test session CRUD operations"""
    
    def test_create_session(self, api_client, unique_id):
        """Test creating a new session"""
        session_data = {
            "name": f"Test Session {unique_id}",
            "mode": "General"
        }
        response = api_client.post(f"{BASE_URL}/api/chat/sessions", json=session_data)
        assert response.status_code == 200
        
        data = response.json()
        assert "id" in data
        assert data["name"] == session_data["name"]
        assert data["mode"] == "General"
        assert "created_at" in data
        assert "updated_at" in data
        
        # Cleanup
        api_client.delete(f"{BASE_URL}/api/chat/sessions/{data['id']}")
    
    def test_create_session_with_different_modes(self, api_client, unique_id):
        """Test creating sessions with different modes"""
        modes = ["General", "Trading", "Chill", "Expert", "Dev", "Hacker"]
        created_sessions = []
        
        for mode in modes:
            session_data = {
                "name": f"Test {mode} Session {unique_id}",
                "mode": mode
            }
            response = api_client.post(f"{BASE_URL}/api/chat/sessions", json=session_data)
            assert response.status_code == 200, f"Failed to create {mode} session"
            data = response.json()
            assert data["mode"] == mode
            created_sessions.append(data["id"])
        
        # Cleanup
        for session_id in created_sessions:
            api_client.delete(f"{BASE_URL}/api/chat/sessions/{session_id}")
    
    def test_get_sessions(self, api_client, test_session):
        """Test getting all sessions"""
        response = api_client.get(f"{BASE_URL}/api/chat/sessions")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        # Verify our test session is in the list
        session_ids = [s["id"] for s in data]
        assert test_session["id"] in session_ids
    
    def test_get_single_session(self, api_client, test_session):
        """Test getting a specific session by ID"""
        response = api_client.get(f"{BASE_URL}/api/chat/sessions/{test_session['id']}")
        assert response.status_code == 200
        
        data = response.json()
        assert data["id"] == test_session["id"]
        assert data["name"] == test_session["name"]
    
    def test_get_nonexistent_session(self, api_client):
        """Test getting a session that doesn't exist"""
        fake_id = str(uuid.uuid4())
        response = api_client.get(f"{BASE_URL}/api/chat/sessions/{fake_id}")
        assert response.status_code == 404
    
    def test_delete_session(self, api_client, unique_id):
        """Test deleting a session"""
        # Create a session to delete
        session_data = {"name": f"Delete Test {unique_id}", "mode": "General"}
        create_response = api_client.post(f"{BASE_URL}/api/chat/sessions", json=session_data)
        assert create_response.status_code == 200
        session_id = create_response.json()["id"]
        
        # Delete the session
        delete_response = api_client.delete(f"{BASE_URL}/api/chat/sessions/{session_id}")
        assert delete_response.status_code == 200
        
        # Verify it's deleted
        get_response = api_client.get(f"{BASE_URL}/api/chat/sessions/{session_id}")
        assert get_response.status_code == 404


class TestModeSwitch:
    """Test mode switching functionality"""
    
    def test_update_session_mode(self, api_client, test_session):
        """Test updating session mode"""
        new_mode = "Trading"
        response = api_client.patch(
            f"{BASE_URL}/api/chat/sessions/{test_session['id']}/mode?mode={new_mode}"
        )
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] == "updated"
        assert data["mode"] == new_mode
        
        # Verify the change persisted
        get_response = api_client.get(f"{BASE_URL}/api/chat/sessions/{test_session['id']}")
        assert get_response.json()["mode"] == new_mode
    
    def test_update_session_invalid_mode(self, api_client, test_session):
        """Test updating session with invalid mode"""
        response = api_client.patch(
            f"{BASE_URL}/api/chat/sessions/{test_session['id']}/mode?mode=InvalidMode"
        )
        assert response.status_code == 400


class TestMessages:
    """Test message operations"""
    
    def test_get_messages_empty_session(self, api_client, test_session):
        """Test getting messages from empty session"""
        response = api_client.get(
            f"{BASE_URL}/api/chat/sessions/{test_session['id']}/messages"
        )
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 0
    
    def test_send_message_and_get_response(self, api_client, test_session):
        """Test sending a message and receiving AI response"""
        message_data = {
            "session_id": test_session["id"],
            "content": "Bonjour, comment vas-tu?",
            "mode": "General"
        }
        
        # Send message (this may take time due to LLM call)
        response = api_client.post(
            f"{BASE_URL}/api/chat/send",
            json=message_data,
            timeout=120  # LLM calls can be slow
        )
        assert response.status_code == 200
        
        data = response.json()
        assert "message" in data
        assert data["message"]["role"] == "assistant"
        assert len(data["message"]["content"]) > 0
        assert "tools_used" in data
    
    def test_messages_persist_in_session(self, api_client, test_session):
        """Test that messages are persisted in the session"""
        # Send a message
        message_data = {
            "session_id": test_session["id"],
            "content": "Test message for persistence",
            "mode": "General"
        }
        
        send_response = api_client.post(
            f"{BASE_URL}/api/chat/send",
            json=message_data,
            timeout=120
        )
        assert send_response.status_code == 200
        
        # Get messages and verify persistence
        get_response = api_client.get(
            f"{BASE_URL}/api/chat/sessions/{test_session['id']}/messages"
        )
        assert get_response.status_code == 200
        
        messages = get_response.json()
        assert len(messages) >= 2  # User message + assistant response
        
        # Verify user message is there
        user_messages = [m for m in messages if m["role"] == "user"]
        assert len(user_messages) >= 1
        assert any("Test message for persistence" in m["content"] for m in user_messages)


class TestWebSearch:
    """Test web search functionality"""
    
    def test_web_search_with_explicit_syntax(self, api_client, test_session):
        """Test web search using [search: query] syntax"""
        message_data = {
            "session_id": test_session["id"],
            "content": "[search: Python programming language]",
            "mode": "General"
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/chat/send",
            json=message_data,
            timeout=120
        )
        assert response.status_code == 200
        
        data = response.json()
        # Check if web_search tool was used
        assert "tools_used" in data
        assert "web_search" in data["tools_used"]
