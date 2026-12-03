"""Server-side PostHog capture (shared "All Projects" project).

distinct_id is the internal numeric user id (never an email or username), the
same id the mobile app identifies with. Fire-and-forget on a daemon thread with
a short timeout: analytics must never slow down or break a request. Off when
POSTHOG_DISABLED=1 or under tests.
"""
import json
import os
import threading
from datetime import datetime, timezone

import requests

POSTHOG_KEY = os.environ.get("POSTHOG_PROJECT_KEY", "phc_BhbTt7C4aSQmfmiPnPNGWkbUi8zAKQp7SoKCiggp92Y2")  # public, write-only
POSTHOG_HOST = os.environ.get("POSTHOG_HOST", "https://us.i.posthog.com").rstrip("/")


def _enabled():
    if os.environ.get("POSTHOG_DISABLED") == "1":
        return False
    if os.environ.get("PYTEST_CURRENT_TEST") or os.environ.get("FLASK_ENV") == "testing":
        return False
    return True


def _valid_id(distinct_id):
    return distinct_id is not None and str(distinct_id) != "" and "@" not in str(distinct_id)


def _send(body):
    try:
        requests.post(
            f"{POSTHOG_HOST}/i/v0/e/",
            data=json.dumps(body),
            headers={"Content-Type": "application/json"},
            timeout=3,
        )
    except Exception:
        pass


def capture(distinct_id, event, properties=None):
    """Send one event. Never raises, never blocks."""
    if not _enabled() or not _valid_id(distinct_id) or not event:
        return
    body = {
        "api_key": POSTHOG_KEY,
        "event": event,
        "distinct_id": str(distinct_id),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "properties": {
            "app": "playtracker",
            "platform": "server",
            "surface": "playtracker-backend",
            "$lib": "playtracker-server",
            **(properties or {}),
        },
    }
    try:
        threading.Thread(target=_send, args=(body,), daemon=True).start()
    except Exception:
        pass


def person_set(email=None, created_at=None):
    """Person properties: email is a person property only, never an event property."""
    props = {}
    if email and "@" in str(email):
        props["email"] = str(email).strip().lower()
    if created_at:
        props["created_at"] = str(created_at)
    return props


def sign_up_completed(user_id, method, email=None):
    capture(user_id, "sign_up_completed", {
        "method": method,
        "$set": person_set(email, datetime.now(timezone.utc).isoformat()),
    })


def login_completed(user_id, method, email=None):
    capture(user_id, "login_completed", {"method": method, "$set": person_set(email)})
