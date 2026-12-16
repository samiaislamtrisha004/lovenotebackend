
import secrets
from datetime import date

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import User, Invitation, DateConfirmation, Notification

from app.schemas import (
    UserRegister,
    UserLogin,
    AuthResponse,
    UserResponse,
    InvitationCreate,
    InvitationResponse,
    PublicInvitationResponse,
    DateConfirmationCreate,
    NotificationResponse,
)

from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

Base.metadata.create_all(bind=engine)


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="LoveNote API",
    description="A romantic invitation and date-planning application.",
    version="1.0.0",
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# HOME AND HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to LoveNote API!",
        "status": "running",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "LoveNote",
    }


# --------------------------------------------------
# USER REGISTRATION
# --------------------------------------------------

@app.post(
    "/api/auth/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    user_data: UserRegister,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(User)
        .filter(User.email == user_data.email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    try:
        password_hash = hash_password(user_data.password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )

    new_user = User(
        name=user_data.name.strip(),
        email=user_data.email,
        password_hash=password_hash,
    )

    db.add(new_user)

    try:
        db.commit()
        db.refresh(new_user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create your account. Please try again.",
        )

    token = create_access_token({
        "sub": str(new_user.id)
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": new_user,
    }


# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------

@app.post("/api/auth/login", response_model=AuthResponse)
def login(
    login_data: UserLogin,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter(User.email == login_data.email)
        .first()
    )

    if not user or not verify_password(
        login_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    token = create_access_token({
        "sub": str(user.id)
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }


# --------------------------------------------------
# GET CURRENT USER
# --------------------------------------------------

@app.get("/api/auth/me", response_model=UserResponse)
def get_my_account(
    current_user: User = Depends(get_current_user),
):
    return current_user


# --------------------------------------------------
# CREATE INVITATION
# Login required
# --------------------------------------------------

@app.post(
    "/api/invitations",
    response_model=InvitationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_invitation(
    invitation_data: InvitationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    invitation = Invitation(
        user_id=current_user.id,
        invitation_code=secrets.token_urlsafe(32),
        sender_name=current_user.name,
        sender_email=current_user.email,
        receiver_name=invitation_data.receiver_name.strip(),
        personal_message=(
            invitation_data.personal_message.strip()
            if invitation_data.personal_message
            else None
        ),
        status="pending",
    )

    db.add(invitation)

    try:
        db.commit()
        db.refresh(invitation)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create the invitation. Please try again.",
        )

    return invitation


# --------------------------------------------------
# GET PUBLIC INVITATION
# No login required
# --------------------------------------------------

@app.get(
    "/api/public/invitations/{code}",
    response_model=PublicInvitationResponse,
)
def get_public_invitation(
    code: str,
    db: Session = Depends(get_db),
):
    invitation = (
        db.query(Invitation)
        .filter(Invitation.invitation_code == code)
        .first()
    )

    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    return invitation


# --------------------------------------------------
# ACCEPT INVITATION AND CONFIRM DATE
# No login required
# --------------------------------------------------

@app.post("/api/public/invitations/{code}/confirm")
def confirm_invitation(
    code: str,
    confirmation_data: DateConfirmationCreate,
    db: Session = Depends(get_db),
):
    # Lock the invitation row to prevent simultaneous responses.
    invitation = (
        db.query(Invitation)
        .filter(Invitation.invitation_code == code)
        .with_for_update()
        .first()
    )

    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This invitation has already received a response.",
        )

    # Validate the date on the backend too.
    if confirmation_data.selected_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please select today or a future date.",
        )

    if not confirmation_data.location.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a meeting location.",
        )

    confirmation = DateConfirmation(
        invitation_id=invitation.id,
        selected_date=confirmation_data.selected_date,
        selected_time=confirmation_data.selected_time,
        location=confirmation_data.location.strip(),
        receiver_message=(
            confirmation_data.receiver_message.strip()
            if confirmation_data.receiver_message
            else None
        ),
    )

    invitation.status = "accepted"

    db.add(confirmation)

    # Invitations created by registered users have a user_id.
    # Older invitations without an owner can still receive a response.
    if invitation.user_id is not None:
        notification = Notification(
            user_id=invitation.user_id,
            invitation_id=invitation.id,
            title="Your invitation was accepted! ♡",
            message=(
                f"{invitation.receiver_name} accepted your date invitation "
                "and selected the date details."
            ),
            is_read=False,
        )

        db.add(notification)

    try:
        db.commit()
        db.refresh(confirmation)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save your date confirmation. Please try again.",
        )

    return {
        "message": "Your date has been confirmed!",
        "status": "accepted",
        "confirmation": {
            "id": confirmation.id,
            "invitation_id": confirmation.invitation_id,
            "selected_date": confirmation.selected_date,
            "selected_time": confirmation.selected_time,
            "location": confirmation.location,
            "receiver_message": confirmation.receiver_message,
            "confirmed_at": confirmation.confirmed_at,
        },
    }


# --------------------------------------------------
# DECLINE INVITATION
# No login required
# --------------------------------------------------

@app.post("/api/public/invitations/{code}/decline")
def decline_invitation(
    code: str,
    db: Session = Depends(get_db),
):
    invitation = (
        db.query(Invitation)
        .filter(Invitation.invitation_code == code)
        .with_for_update()
        .first()
    )

    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This invitation has already received a response.",
        )

    invitation.status = "declined"

    if invitation.user_id is not None:
        notification = Notification(
            user_id=invitation.user_id,
            invitation_id=invitation.id,
            title="Invitation response received",
            message=(
                f"{invitation.receiver_name} responded to your "
                "date invitation."
            ),
            is_read=False,
        )

        db.add(notification)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to record your response. Please try again.",
        )

    return {
        "message": "Your response has been recorded.",
        "status": "declined",
    }


# --------------------------------------------------
# DASHBOARD: GET MY INVITATIONS
# Login required
# --------------------------------------------------

@app.get(
    "/api/dashboard/invitations",
    response_model=list[InvitationResponse],
)
def get_my_invitations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Invitation)
        .filter(Invitation.user_id == current_user.id)
        .order_by(Invitation.created_at.desc())
        .all()
    )


# --------------------------------------------------
# DASHBOARD: GET DATE CONFIRMATION
# Login required; invitation ownership checked
# --------------------------------------------------

@app.get("/api/dashboard/invitations/{invitation_id}/confirmation")
def get_invitation_confirmation(
    invitation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    invitation = (
        db.query(Invitation)
        .filter(
            Invitation.id == invitation_id,
            Invitation.user_id == current_user.id,
        )
        .first()
    )

    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    confirmation = (
        db.query(DateConfirmation)
        .filter(DateConfirmation.invitation_id == invitation.id)
        .first()
    )

    if not confirmation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No date confirmation is available yet.",
        )

    return {
        "id": confirmation.id,
        "invitation_id": confirmation.invitation_id,
        "selected_date": confirmation.selected_date,
        "selected_time": confirmation.selected_time,
        "location": confirmation.location,
        "receiver_message": confirmation.receiver_message,
        "confirmed_at": confirmation.confirmed_at,
    }


# --------------------------------------------------
# DASHBOARD: GET NOTIFICATIONS
# Login required
# --------------------------------------------------

@app.get(
    "/api/dashboard/notifications",
    response_model=list[NotificationResponse],
)
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )


# --------------------------------------------------
# DASHBOARD: GET UNREAD NOTIFICATION COUNT
# Login required
# --------------------------------------------------

@app.get("/api/dashboard/notifications/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    count = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
        )
        .count()
    )

    return {
        "unread_count": count,
    }


# --------------------------------------------------
# DASHBOARD: MARK NOTIFICATION AS READ
# Login required
# --------------------------------------------------

@app.patch("/api/dashboard/notifications/{notification_id}/read")
def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
        .first()
    )

    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )

    notification.is_read = True

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update the notification. Please try again.",
        )

    return {
        "message": "Notification marked as read.",
    }
