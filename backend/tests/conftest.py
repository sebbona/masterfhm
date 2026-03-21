"""
E.V.E Backend Tests - Shared Fixtures
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def unique_id():
    """Generate unique test identifier"""
    return f"TEST_{uuid.uuid4().hex[:8]}"

@pytest.fixture
def test_session(api_client, unique_id):
    """Create a test session and clean up after"""
    session_data = {
        "name": f"Test Session {unique_id}",
        "mode": "General"
    }
    response = api_client.post(f"{BASE_URL}/api/chat/sessions", json=session_data)
    assert response.status_code == 200, f"Failed to create session: {response.text}"
    session = response.json()
    
    yield session
    
    # Cleanup
    api_client.delete(f"{BASE_URL}/api/chat/sessions/{session['id']}")
