from __future__ import annotations

from datetime import date
import hashlib
import hmac
import re
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


PASSWORD_ITERATIONS = 310_000
SESSION_TTL_SECONDS = 30 * 24 * 60 * 60
SESSION_COOKIE_NAME = "travelmate_session"
_DUMMY_SALT = bytes(16)
_EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class AuthError(Exception):
    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


def normalize_identifier(value: str) -> str:
    identifier = value.strip()
    if "@" in identifier:
        if not _EMAIL_PATTERN.fullmatch(identifier):
            raise ValueError("Enter a valid email address or mobile number.")
        return identifier.lower()

    compact_phone = re.sub(r"[\s().-]", "", identifier)
    if not re.fullmatch(r"\+?\d{8,15}", compact_phone):
        raise ValueError("Enter a valid email address or mobile number.")
    if not compact_phone.startswith("+") and len(compact_phone) == 10:
        compact_phone = f"+91{compact_phone}"
    return compact_phone


class SignUpRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=100)
    place: str = Field(min_length=2, max_length=120)
    date_of_birth: date
    gender: Literal["woman", "man", "non_binary", "prefer_not_to_say"]
    identifier: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name", "place")
    @classmethod
    def require_nonblank_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("This field cannot be blank.")
        return value.strip()

    @field_validator("date_of_birth")
    @classmethod
    def require_past_date(cls, value: date) -> date:
        if value >= date.today():
            raise ValueError("Date of birth must be in the past.")
        return value

    @field_validator("identifier")
    @classmethod
    def validate_identifier(cls, value: str) -> str:
        return normalize_identifier(value)


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("identifier")
    @classmethod
    def validate_identifier(cls, value: str) -> str:
        return normalize_identifier(value)


class AuthenticatedUser(BaseModel):
    id: str
    name: str
    place: str
    date_of_birth: date
    age: int
    gender: Literal["woman", "man", "non_binary", "prefer_not_to_say"]
    identifier: str
    identifier_type: Literal["email", "phone"]


class AuthStore:
    def __init__(self, database_path: Path) -> None:
        self.database_path = database_path
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    place TEXT NOT NULL,
                    date_of_birth TEXT NOT NULL,
                    gender TEXT NOT NULL,
                    identifier TEXT NOT NULL UNIQUE,
                    identifier_type TEXT NOT NULL,
                    password_salt BLOB NOT NULL,
                    password_hash BLOB NOT NULL,
                    created_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    expires_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS sessions_user_id_idx
                    ON sessions(user_id);
                """
            )

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.database_path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    @staticmethod
    def _password_hash(password: str, salt: bytes) -> bytes:
        return hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
        )

    @staticmethod
    def _token_hash(token: str) -> str:
        return hashlib.sha256(token.encode("ascii")).hexdigest()

    @staticmethod
    def _age(birth_date: date) -> int:
        today = date.today()
        return today.year - birth_date.year - (
            (today.month, today.day) < (birth_date.month, birth_date.day)
        )

    def _public_user(self, row: sqlite3.Row) -> AuthenticatedUser:
        birth_date = date.fromisoformat(row["date_of_birth"])
        return AuthenticatedUser(
            id=row["id"],
            name=row["name"],
            place=row["place"],
            date_of_birth=birth_date,
            age=self._age(birth_date),
            gender=row["gender"],
            identifier=row["identifier"],
            identifier_type=row["identifier_type"],
        )

    def _create_session(
        self, connection: sqlite3.Connection, user_id: str
    ) -> str:
        token = secrets.token_urlsafe(32)
        token_hash = self._token_hash(token)
        now = int(time.time())
        connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        connection.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (token_hash, user_id, now + SESSION_TTL_SECONDS),
        )
        return token

    def sign_up(self, payload: SignUpRequest) -> tuple[AuthenticatedUser, str]:
        salt = secrets.token_bytes(16)
        password_hash = self._password_hash(payload.password, salt)
        identifier_type: Literal["email", "phone"] = (
            "email" if "@" in payload.identifier else "phone"
        )
        user_id = secrets.token_hex(16)
        with self._connect() as connection:
            try:
                connection.execute(
                    """
                    INSERT INTO users (
                        id, name, place, date_of_birth, gender, identifier,
                        identifier_type, password_salt, password_hash, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        user_id,
                        payload.name,
                        payload.place,
                        payload.date_of_birth.isoformat(),
                        payload.gender,
                        payload.identifier,
                        identifier_type,
                        salt,
                        password_hash,
                        int(time.time()),
                    ),
                )
            except sqlite3.IntegrityError as error:
                if "users.identifier" in str(error):
                    raise AuthError(
                        409, "An account already exists for this email or phone."
                    ) from error
                raise
            token = self._create_session(connection, user_id)
            row = connection.execute(
                "SELECT * FROM users WHERE id = ?", (user_id,)
            ).fetchone()
        if row is None:
            raise RuntimeError("The newly created account could not be loaded.")
        return self._public_user(row), token

    def sign_in(self, identifier: str, password: str) -> tuple[AuthenticatedUser, str]:
        with self._connect() as connection:
            row = connection.execute(
                "SELECT * FROM users WHERE identifier = ?", (identifier,)
            ).fetchone()
            salt = row["password_salt"] if row is not None else _DUMMY_SALT
            expected_hash = (
                row["password_hash"] if row is not None else self._password_hash("", salt)
            )
            supplied_hash = self._password_hash(password, salt)
            if row is None or not hmac.compare_digest(supplied_hash, expected_hash):
                raise AuthError(401, "Email/phone or password is incorrect.")
            token = self._create_session(connection, row["id"])
            user = self._public_user(row)
        return user, token

    def get_user(self, token: str | None) -> AuthenticatedUser | None:
        if not token:
            return None
        now = int(time.time())
        token_hash = self._token_hash(token)
        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT users.*
                FROM sessions
                JOIN users ON users.id = sessions.user_id
                WHERE sessions.token_hash = ? AND sessions.expires_at > ?
                """,
                (token_hash, now),
            ).fetchone()
            connection.execute(
                "DELETE FROM sessions WHERE token_hash = ? AND expires_at <= ?",
                (token_hash, now),
            )
        return self._public_user(row) if row is not None else None

    def sign_out(self, token: str | None) -> None:
        if not token:
            return
        with self._connect() as connection:
            connection.execute(
                "DELETE FROM sessions WHERE token_hash = ?",
                (self._token_hash(token),),
            )
