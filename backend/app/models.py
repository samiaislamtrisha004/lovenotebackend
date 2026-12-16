
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Date,
    Time,
    Boolean,
    ForeignKey,
    Enum,
)
from sqlalchemy.sql import func

from app.database import Base


# --------------------------------------------------
# USER MODEL
# --------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )


# --------------------------------------------------
# INVITATION MODEL
# --------------------------------------------------

class Invitation(Base):
    __tablename__ = "invitations"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    invitation_code = Column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
    )

    sender_name = Column(String(100), nullable=False)
    receiver_name = Column(String(100), nullable=False)
    personal_message = Column(Text, nullable=True)
    sender_email = Column(String(255), nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )

    status = Column(
        Enum("pending", "accepted", "declined"),
        nullable=False,
        default="pending",
        server_default="pending",
        index=True,
    )


# --------------------------------------------------
# DATE CONFIRMATION MODEL
# --------------------------------------------------

class DateConfirmation(Base):
    __tablename__ = "date_confirmations"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)

    invitation_id = Column(
        Integer,
        ForeignKey("invitations.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )

    selected_date = Column(Date, nullable=False)
    selected_time = Column(Time, nullable=False)
    location = Column(String(255), nullable=False)
    receiver_message = Column(Text, nullable=True)

    confirmed_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )


# --------------------------------------------------
# NOTIFICATION MODEL
# --------------------------------------------------

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    invitation_id = Column(
        Integer,
        ForeignKey("invitations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=True)

    is_read = Column(
        Boolean,
        default=False,
        server_default="0",
        nullable=False,
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )
