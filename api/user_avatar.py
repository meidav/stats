"""Profile pictures for user accounts, stored on the users row.

The image lives in SQLite next to the account, so it persists with the database
volume and is removed when the account is deleted. No separate file storage.
"""

import base64

from api.brand import APP_URL
from api.user_schema import ensure_user_schema
from db_utils import db_manager

MAX_AVATAR_BYTES = 2 * 1024 * 1024
_MIME_BY_MAGIC = (
    (b"\x89PNG", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
)

_schema_ready = False


def _ready():
    global _schema_ready
    if not _schema_ready:
        ensure_user_schema()
        _schema_ready = True


def _decode(photo):
    raw = str(photo or "").strip()
    if raw.startswith("data:"):
        raw = raw.partition(",")[2]
    try:
        data = base64.b64decode(raw, validate=False)
    except (ValueError, TypeError):
        raise ValueError("photo must be a base64 image")
    if not data:
        raise ValueError("photo is empty")
    if len(data) > MAX_AVATAR_BYTES:
        raise ValueError("photo is too large")
    for magic, mime in _MIME_BY_MAGIC:
        if data.startswith(magic):
            return data, mime
    if data.startswith(b"RIFF") and b"WEBP" in data[:16]:
        return data, "image/webp"
    raise ValueError("photo must be a jpg, png, or webp")


def save_user_avatar(user_id, photo):
    _ready()
    data, mime = _decode(photo)
    db_manager.execute_query(
        """
        UPDATE users
        SET avatar_bytes = ?, avatar_mime = ?,
            avatar_version = COALESCE(avatar_version, 0) + 1
        WHERE id = ?
        """,
        (data, mime, int(user_id)),
        fetch_all=False,
    )


def clear_user_avatar(user_id):
    _ready()
    db_manager.execute_query(
        """
        UPDATE users
        SET avatar_bytes = NULL, avatar_mime = NULL,
            avatar_version = COALESCE(avatar_version, 0) + 1
        WHERE id = ?
        """,
        (int(user_id),),
        fetch_all=False,
    )


def get_user_avatar(user_id):
    """Return (bytes, mime) or None."""
    _ready()
    row = db_manager.execute_query(
        "SELECT avatar_bytes, avatar_mime FROM users WHERE id = ?",
        (int(user_id),),
        fetch_one=True,
    )
    if not row or not row["avatar_bytes"]:
        return None
    return bytes(row["avatar_bytes"]), row["avatar_mime"] or "image/jpeg"


def user_extras(user_id):
    """avatar_url and created_at for a user payload."""
    _ready()
    row = db_manager.execute_query(
        "SELECT created_at, avatar_version, (avatar_bytes IS NOT NULL) AS has_avatar FROM users WHERE id = ?",
        (int(user_id),),
        fetch_one=True,
    )
    if not row:
        return {"avatar_url": None, "created_at": None}
    url = None
    if row["has_avatar"]:
        url = f"{APP_URL}/media/avatars/{int(user_id)}?v={row['avatar_version'] or 0}"
    return {"avatar_url": url, "created_at": row["created_at"]}


def entrants_for(user_ids):
    """Map user id to {id, name, avatar_url} for showing who entered a game."""
    ids = sorted({int(i) for i in user_ids if i})
    if not ids:
        return {}
    _ready()
    marks = ",".join("?" for _ in ids)
    rows = db_manager.execute_query(
        f"""
        SELECT id, username, display_name, avatar_version,
               (avatar_bytes IS NOT NULL) AS has_avatar
        FROM users WHERE id IN ({marks})
        """,
        tuple(ids),
    )
    out = {}
    for row in rows:
        url = None
        if row["has_avatar"]:
            url = f"{APP_URL}/media/avatars/{row['id']}?v={row['avatar_version'] or 0}"
        out[row["id"]] = {
            "id": row["id"],
            "name": row["display_name"] or row["username"],
            "avatar_url": url,
        }
    return out
