import pytest


@pytest.mark.external
def test_chat_greeting_returns_nonempty_text(client):
    r = client.post("/api/v1/chat/greeting")
    assert r.status_code == 200
    body = r.json()["response"]
    assert isinstance(body, str)
    assert len(body) > 0


@pytest.mark.external
def test_chat_message_returns_nonempty_text(client):
    r = client.post("/api/v1/chat/", json={"message": "What's my current balance?"})
    assert r.status_code == 200
    body = r.json()["response"]
    assert isinstance(body, str)
    assert len(body) > 0
    # Regression guard for the earlier content-extraction bug: Gemini can return
    # a list of content blocks rather than a plain string - make sure we never
    # leak that raw Python repr back to the user.
    assert not body.startswith("[{'type'")


@pytest.mark.external
def test_chat_survives_a_full_turn_with_memory(client):
    """
    Two turns in a row shouldn't error, and the second reply should be able to
    reference the first (conversation_history round-trip actually works).
    """
    r1 = client.post("/api/v1/chat/", json={"message": "My name is Casey."})
    assert r1.status_code == 200

    r2 = client.post("/api/v1/chat/", json={"message": "What did I just tell you my name was?"})
    assert r2.status_code == 200
    assert "casey" in r2.json()["response"].lower()
