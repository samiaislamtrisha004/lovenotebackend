
from datetime import date, time, datetime
from typing import Optional

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator,
)


# --------------------------------------------------
# USER REGISTRATION
# --------------------------------------------------

class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Name cannot be empty.")

        return value

    @field_validator("password")
    @classmethod
    def validate_password_length(cls, value):
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password cannot exceed 72 UTF-8 bytes.")

        return value


# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------

class UserLogin(BaseModel):
    email: EmailStr
    password: str


# --------------------------------------------------
# USER INFORMATION
# --------------------------------------------------

class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# AUTHENTICATION RESPONSE
# --------------------------------------------------

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --------------------------------------------------
# CREATE INVITATION
# --------------------------------------------------

class InvitationCreate(BaseModel):
    receiver_name: str = Field(min_length=1, max_length=100)
    personal_message: Optional[str] = Field(
        default=None,
        max_length=2000,
    )

    @field_validator("receiver_name")
    @classmethod
    def validate_receiver_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Recipient name cannot be empty.")

        return value

    @field_validator("personal_message")
    @classmethod
    def validate_personal_message(cls, value):
        if value is not None:
            value = value.strip()

        return value or None


# --------------------------------------------------
# INVITATION RESPONSE
# --------------------------------------------------

class InvitationResponse(BaseModel):
    id: int
    invitation_code: str
    sender_name: str
    receiver_name: str
    personal_message: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# PUBLIC INVITATION PAGE
# --------------------------------------------------

class PublicInvitationResponse(BaseModel):
    sender_name: str
    receiver_name: str
    personal_message: Optional[str] = None
    status: str

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# DATE CONFIRMATION REQUEST
# --------------------------------------------------

class DateConfirmationCreate(BaseModel):
    selected_date: date
    selected_time: time
    location: str = Field(min_length=1, max_length=255)
    receiver_message: Optional[str] = Field(
        default=None,
        max_length=1000,
    )

    @field_validator("location")
    @classmethod
    def validate_location(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Location cannot be empty.")

        return value

    @field_validator("receiver_message")
    @classmethod
    def validate_receiver_message(cls, value):
        if value is not None:
            value = value.strip()

        return value or None


# --------------------------------------------------
# DATE CONFIRMATION RESPONSE
# --------------------------------------------------

class DateConfirmationResponse(BaseModel):
    id: int
    invitation_id: int
    selected_date: date
    selected_time: time
    location: str
    receiver_message: Optional[str] = None
    confirmed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# --------------------------------------------------
# NOTIFICATION RESPONSE
# --------------------------------------------------

class NotificationResponse(BaseModel):
    id: int
    invitation_id: int
    title: str
    message: Optional[str] = None
    is_read: bool
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
