
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
import bcrypt

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User


# --------------------------------------------------
# LOAD ENVIRONMENT VARIABLES
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

try:
    JWT_EXPIRE_MINUTES = int(
        os.getenv("JWT_EXPIRE_MINUTES", "1440")
    )
except ValueError:
    raise RuntimeError(
        "JWT_EXPIRE_MINUTES must be a valid integer."
    )

if JWT_EXPIRE_MINUTES <= 0:
    raise RuntimeError(
        "JWT_EXPIRE_MINUTES must be greater than zero."
    )


# --------------------------------------------------
# OAUTH2 CONFIGURATION
# --------------------------------------------------

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login"
)


# --------------------------------------------------
# PASSWORD HASHING
# --------------------------------------------------

def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")

    if len(password_bytes) > 72:
        raise ValueError(
            "Password cannot exceed 72 UTF-8 bytes."
        )

    hashed_password = bcrypt.hashpw(
        password_bytes,
        bcrypt.gensalt(),
    )

    return hashed_password.decode("utf-8")


def verify_password(
    password: str,
    password_hash: str,
) -> bool:

    password_bytes = password.encode("utf-8")

    if len(password_bytes) > 72:
        return False

    try:
        return bcrypt.checkpw(
            password_bytes,
            password_hash.encode("utf-8"),
        )

    except (ValueError, TypeError, OverflowError):
        return False


# --------------------------------------------------
# JWT CONFIGURATION CHECK
# --------------------------------------------------

def validate_jwt_configuration():
    if not JWT_SECRET:
        raise RuntimeError(
            "JWT_SECRET is missing from the .env file."
        )

    if len(JWT_SECRET) < 32:
        raise RuntimeError(
            "JWT_SECRET must contain at least 32 characters. "
            "Use a long random secret."
        )


# --------------------------------------------------
# JWT TOKEN CREATION
# --------------------------------------------------

def create_access_token(data: dict) -> str:

    validate_jwt_configuration()

    if not isinstance(data, dict):
        raise ValueError(
            "Token data must be a dictionary."
        )

    if not data.get("sub"):
        raise ValueError(
            "Token data must contain a user subject (sub)."
        )

    payload = data.copy()

    expiration = datetime.now(timezone.utc) + timedelta(
        minutes=JWT_EXPIRE_MINUTES
    )

    payload["exp"] = expiration

    access_token = jwt.encode(
        payload,
        JWT_SECRET,
        algorithm=JWT_ALGORITHM,
    )

    return access_token


# --------------------------------------------------
# CURRENT USER AUTHENTICATION
# --------------------------------------------------

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:

    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=(
            "Your session is invalid or expired. "
            "Please log in again."
        ),
        headers={
            "WWW-Authenticate": "Bearer"
        },
    )

    try:
        validate_jwt_configuration()

        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM],
            options={
                "require": ["sub", "exp"]
            },
        )

        subject = payload.get("sub")

        user_id = int(subject)

    except HTTPException:
        raise

    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise credentials_error

    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        raise credentials_error

    return user
