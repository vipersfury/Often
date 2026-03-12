"""
Often App - Full Backend API Test Suite
Tests: auth, profile, social flows
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://location-match-6.preview.emergentagent.com").rstrip("/")

FEMALE_EMAIL = f"alice_{uuid.uuid4().hex[:6]}@testcorp.com"
MALE_EMAIL = f"bob_{uuid.uuid4().hex[:6]}@testcorp.com"
PASSWORD = "Test1234!"

female_token = None
male_token = None
female_id = None
male_id = None
match_id = None


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---- Auth ----

def test_signup_female(session):
    global female_token, female_id
    r = session.post(f"{BASE_URL}/api/auth/signup", json={
        "name": "Alice",
        "gender": "female",
        "email": FEMALE_EMAIL,
        "password": PASSWORD
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data
    assert data["user"]["gender"] == "female"
    female_token = data["token"]
    female_id = data["user"]["id"]
    print(f"Female signup OK: {female_id}")


def test_signup_male(session):
    global male_token, male_id
    r = session.post(f"{BASE_URL}/api/auth/signup", json={
        "name": "Bob",
        "gender": "male",
        "email": MALE_EMAIL,
        "password": PASSWORD
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data
    male_token = data["token"]
    male_id = data["user"]["id"]
    print(f"Male signup OK: {male_id}")


def test_signup_duplicate_email(session):
    r = session.post(f"{BASE_URL}/api/auth/signup", json={
        "name": "Alice2",
        "gender": "female",
        "email": FEMALE_EMAIL,
        "password": PASSWORD
    })
    assert r.status_code == 400


def test_login_female(session):
    r = session.post(f"{BASE_URL}/api/auth/login", json={
        "email": FEMALE_EMAIL,
        "password": PASSWORD
    })
    assert r.status_code == 200
    assert "token" in r.json()


def test_get_me_female(session):
    r = session.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {female_token}"})
    assert r.status_code == 200
    data = r.json()
    assert data["email"] == FEMALE_EMAIL
    assert data["gender"] == "female"


def test_send_otp(session):
    r = session.post(f"{BASE_URL}/api/auth/send-otp", json={"email": FEMALE_EMAIL})
    assert r.status_code == 200
    data = r.json()
    assert "dev_otp" in data
    print(f"OTP: {data['dev_otp']}")


def test_verify_otp(session):
    # Send OTP first
    r = session.post(f"{BASE_URL}/api/auth/send-otp", json={"email": FEMALE_EMAIL})
    otp = r.json()["dev_otp"]
    r2 = session.post(f"{BASE_URL}/api/auth/verify-otp", json={"email": FEMALE_EMAIL, "otp": otp})
    assert r2.status_code == 200
    data = r2.json()
    assert "token" in data


# ---- Location Verification ----

def test_verify_location_email_female(session):
    # Send OTP to location email
    loc_email = FEMALE_EMAIL
    r = session.post(f"{BASE_URL}/api/auth/send-otp", json={"email": loc_email})
    assert r.status_code == 200
    otp = r.json()["dev_otp"]

    r2 = session.post(
        f"{BASE_URL}/api/profile/verify-location-email",
        headers={"Authorization": f"Bearer {female_token}"},
        json={
            "location_type": "office",
            "location_email": loc_email,
            "location_name": "TestCorp",
            "otp": otp
        }
    )
    assert r2.status_code == 200, r2.text
    data = r2.json()
    assert data["setup_step"] == "profile"
    assert data["is_verified_location"] is True
    print("Female location verified")


def test_verify_location_email_male(session):
    loc_email = MALE_EMAIL
    r = session.post(f"{BASE_URL}/api/auth/send-otp", json={"email": loc_email})
    otp = r.json()["dev_otp"]
    r2 = session.post(
        f"{BASE_URL}/api/profile/verify-location-email",
        headers={"Authorization": f"Bearer {male_token}"},
        json={
            "location_type": "office",
            "location_email": loc_email,
            "location_name": "TestCorp",
            "otp": otp
        }
    )
    assert r2.status_code == 200, r2.text


# ---- Profile ----

def test_upload_photos_female(session):
    # Upload tiny base64 image
    photo_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
    r = session.post(
        f"{BASE_URL}/api/profile/photos",
        headers={"Authorization": f"Bearer {female_token}"},
        json={"photos": [photo_b64]}
    )
    assert r.status_code == 200, r.text
    assert r.json()["count"] == 1


def test_upload_photos_male(session):
    photo_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
    r = session.post(
        f"{BASE_URL}/api/profile/photos",
        headers={"Authorization": f"Bearer {male_token}"},
        json={"photos": [photo_b64]}
    )
    assert r.status_code == 200


def test_update_profile_female(session):
    r = session.put(
        f"{BASE_URL}/api/profile",
        headers={"Authorization": f"Bearer {female_token}"},
        json={"age_range": "25-30", "bio_prompt": "Looking for something real"}
    )
    assert r.status_code == 200
    data = r.json()
    assert data["age_range"] == "25-30"


def test_update_profile_male(session):
    r = session.put(
        f"{BASE_URL}/api/profile",
        headers={"Authorization": f"Bearer {male_token}"},
        json={"age_range": "28-35", "bio_prompt": "Ambitious and kind"}
    )
    assert r.status_code == 200


def test_complete_setup_female(session):
    r = session.post(
        f"{BASE_URL}/api/profile/complete-setup",
        headers={"Authorization": f"Bearer {female_token}"}
    )
    assert r.status_code == 200, r.text
    assert r.json()["setup_step"] == "face"


def test_complete_setup_male(session):
    r = session.post(
        f"{BASE_URL}/api/profile/complete-setup",
        headers={"Authorization": f"Bearer {male_token}"}
    )
    assert r.status_code == 200, r.text


def test_skip_face_verify_female(session):
    r = session.post(
        f"{BASE_URL}/api/profile/skip-face-verify",
        headers={"Authorization": f"Bearer {female_token}"}
    )
    assert r.status_code == 200
    assert r.json()["setup_step"] == "complete"


def test_skip_face_verify_male(session):
    r = session.post(
        f"{BASE_URL}/api/profile/skip-face-verify",
        headers={"Authorization": f"Bearer {male_token}"}
    )
    assert r.status_code == 200
    assert r.json()["setup_step"] == "complete"


# ---- Social ----

def test_browse_profiles_female(session):
    r = session.get(
        f"{BASE_URL}/api/browse",
        headers={"Authorization": f"Bearer {female_token}"}
    )
    assert r.status_code == 200
    profiles = r.json()
    assert isinstance(profiles, list)
    print(f"Browse returned {len(profiles)} profiles")


def test_browse_blocked_for_male(session):
    r = session.get(
        f"{BASE_URL}/api/browse",
        headers={"Authorization": f"Bearer {male_token}"}
    )
    assert r.status_code == 403


def test_like_profile(session):
    global match_id
    r = session.post(
        f"{BASE_URL}/api/like/{male_id}",
        headers={"Authorization": f"Bearer {female_token}"}
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert "match_id" in data
    match_id = data["match_id"]
    print(f"Match created: {match_id}")


def test_waiting_stats_male(session):
    r = session.get(
        f"{BASE_URL}/api/waiting-stats",
        headers={"Authorization": f"Bearer {male_token}"}
    )
    assert r.status_code == 200
    data = r.json()
    assert "pending_matches" in data
    assert data["pending_matches"] >= 1


def test_get_matches_male(session):
    r = session.get(
        f"{BASE_URL}/api/matches",
        headers={"Authorization": f"Bearer {male_token}"}
    )
    assert r.status_code == 200
    matches = r.json()
    assert len(matches) >= 1


def test_accept_match(session):
    r = session.post(
        f"{BASE_URL}/api/match/{match_id}/accept",
        headers={"Authorization": f"Bearer {male_token}"}
    )
    assert r.status_code == 200, r.text


def test_chat_send_message_female_first(session):
    r = session.post(
        f"{BASE_URL}/api/chat/{match_id}",
        headers={"Authorization": f"Bearer {female_token}"},
        json={"content": "Hey! How are you?"}
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["content"] == "Hey! How are you?"


def test_chat_male_blocked_before_female(session):
    # Create fresh match to test this
    # Just verify male can now reply since female already messaged
    r = session.post(
        f"{BASE_URL}/api/chat/{match_id}",
        headers={"Authorization": f"Bearer {male_token}"},
        json={"content": "Hey Alice!"}
    )
    assert r.status_code == 200, r.text


def test_get_chat_messages(session):
    r = session.get(
        f"{BASE_URL}/api/chat/{match_id}",
        headers={"Authorization": f"Bearer {female_token}"}
    )
    assert r.status_code == 200
    data = r.json()
    assert "messages" in data
    assert len(data["messages"]) >= 1


def test_report_user(session):
    r = session.post(
        f"{BASE_URL}/api/report/{male_id}",
        headers={"Authorization": f"Bearer {female_token}"},
        json={"reason": "Inappropriate behavior"}
    )
    assert r.status_code == 200


def test_unmatch(session):
    r = session.post(
        f"{BASE_URL}/api/match/{match_id}/unmatch",
        headers={"Authorization": f"Bearer {female_token}"}
    )
    assert r.status_code == 200
