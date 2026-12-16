
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Heart,
  CalendarDays,
  Clock,
  MapPin,
  Send,
  Sparkles,
} from "lucide-react";

import { apiRequest } from "../services/api";
import "../styles/PublicInvitation.css";

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function PublicInvitation() {
  const { invitationCode } = useParams();

  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showDateForm, setShowDateForm] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [location, setLocation] = useState("");
  const [receiverMessage, setReceiverMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [responseStatus, setResponseStatus] = useState("");

  // NO BUTTON MOVEMENT
  const buttonAreaRef = useRef(null);
  const noButtonRef = useRef(null);
  const [noPosition, setNoPosition] = useState(null);

  function moveNoButton() {
    const area = buttonAreaRef.current;
    const button = noButtonRef.current;

    if (!area || !button) return;

    const areaWidth = area.clientWidth;
    const areaHeight = area.clientHeight;

    const buttonWidth = button.offsetWidth;
    const buttonHeight = button.offsetHeight;

    // Keep the No button in the right-hand area.
    const minX = Math.min(areaWidth * 0.56, areaWidth - buttonWidth);
    const maxX = Math.max(minX, areaWidth - buttonWidth);

    const maxY = Math.max(0, areaHeight - buttonHeight);

    const currentX = noPosition?.x ?? maxX;
    const currentY = noPosition?.y ?? 0;

    let newX = currentX;
    let newY = currentY;

    // Choose a noticeably different destination.
    for (let attempt = 0; attempt < 15; attempt++) {
      newX = minX + Math.random() * (maxX - minX);
      newY = Math.random() * maxY;

      const distance = Math.hypot(
        newX - currentX,
        newY - currentY
      );

      if (distance > 35) break;
    }

    setNoPosition({ x: newX, y: newY });
  }

  // LOAD INVITATION
  useEffect(() => {
    let active = true;

    async function loadInvitation() {
      setLoading(true);
      setError("");
      setInvitation(null);
      setResponseStatus("");
      setShowDateForm(false);

      try {
        const data = await apiRequest(
          `/public/invitations/${encodeURIComponent(invitationCode)}`
        );

        if (active) {
          setInvitation(data);

          if (data.status !== "pending") {
            setResponseStatus(data.status);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "This invitation could not be found."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInvitation();

    return () => {
      active = false;
    };
  }, [invitationCode]);

  // YES BUTTON
  function handleAccept() {
    setShowDateForm(true);
    setError("");
  }

  // CONFIRM DATE
  async function handleConfirmDate(event) {
    event.preventDefault();

    if (submitting) return;

    if (!selectedDate || selectedDate < getToday()) {
      setError("Please select today or a future date.");
      return;
    }

    if (!selectedTime) {
      setError("Please select a time for your date.");
      return;
    }

    if (!location.trim()) {
      setError("Please enter a meeting location.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      await apiRequest(
        `/public/invitations/${encodeURIComponent(invitationCode)}/confirm`,
        {
          method: "POST",
          body: JSON.stringify({
            selected_date: selectedDate,
            selected_time: selectedTime,
            location: location.trim(),
            receiver_message: receiverMessage.trim() || null,
          }),
        }
      );

      setResponseStatus("accepted");
      setShowDateForm(false);
    } catch (err) {
      setError(
        err.message ||
          "Your response could not be saved. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // LOADING
  if (loading) {
    return (
      <div className="public-loading">
        <div className="public-loading-heart">♡</div>
        <p>Opening something special...</p>
      </div>
    );
  }

  // NOT FOUND
  if (error && !invitation) {
    return (
      <div className="public-page">
        <div className="public-card unavailable-card">
          <div className="public-envelope">💌</div>
          <h1>Oops! Invitation not found.</h1>
          <p>{error}</p>
          <p className="unavailable-note">
            Please check that you have the correct invitation link.
          </p>
          <div className="public-footer">Made with love ♡</div>
        </div>
      </div>
    );
  }

  if (!invitation) return null;

  // Support the common message field names.
  const personalMessage =
    invitation.personal_message ??
    invitation.message ??
    invitation.invitation_message ??
    "";

  return (
    <div className="public-page">
      <div className="public-decoration public-decoration-left">♡</div>
      <div className="public-decoration public-decoration-right">✦</div>

      <main className="public-card">
        <div className="public-top-label">
          <Sparkles size={15} />
          A SPECIAL INVITATION FOR YOU
          <Sparkles size={15} />
        </div>

        <div className="public-envelope">💌</div>

        <p className="public-intro">
          Hey, {invitation.receiver_name}!
        </p>

        <h1>
          You've been invited
          <span> to a date!</span>
        </h1>

        <div className="public-heart-divider">
          <span>♡</span>
          <span>♡</span>
          <span>♡</span>
        </div>

        <p className="public-sender">
          A little invitation from
          <strong> {invitation.sender_name}</strong>
        </p>

        {/* PERSONAL MESSAGE */}
        {personalMessage && (
          <section className="public-message">
            <div className="message-heading">
              <Heart size={17} fill="currentColor" />
              A message for you
            </div>

            <div className="message-content">
              <span className="message-quote">“</span>
              <p>{personalMessage}</p>
              <span className="message-quote closing-quote">”</span>
            </div>
          </section>
        )}

        {/* ACCEPTED */}
        {responseStatus === "accepted" ? (
          <div className="response-result accepted-result">
            <div className="result-emoji">🥰</div>
            <h2>It's a date!</h2>
            <p>
              Your response has been sent to {invitation.sender_name}.
              Get ready for a lovely time together!
            </p>
            <div className="result-hearts">♡ ♥ ♡</div>
          </div>

        ) : responseStatus === "declined" ? (
          <div className="response-result declined-result">
            <div className="result-emoji">💗</div>
            <h2>Response sent</h2>
            <p>
              Your response has been sent to {invitation.sender_name}.
            </p>
          </div>

        ) : showDateForm ? (
          /* DATE FORM */
          <div className="date-form-section">
            <div className="date-form-heading">
              <h2>Yay! Let's plan our date!</h2>
              <p>Choose the details for your special day.</p>
            </div>

            <form onSubmit={handleConfirmDate}>
              <div className="public-form-field">
                <label htmlFor="selectedDate">
                  <CalendarDays size={16} />
                  Date
                </label>
                <input
                  id="selectedDate"
                  type="date"
                  min={getToday()}
                  value={selectedDate}
                  onChange={(event) =>
                    setSelectedDate(event.target.value)
                  }
                  required
                />
              </div>

              <div className="public-form-field">
                <label htmlFor="selectedTime">
                  <Clock size={16} />
                  Time
                </label>
                <input
                  id="selectedTime"
                  type="time"
                  value={selectedTime}
                  onChange={(event) =>
                    setSelectedTime(event.target.value)
                  }
                  required
                />
              </div>

              <div className="public-form-field">
                <label htmlFor="location">
                  <MapPin size={16} />
                  Where should we meet?
                </label>
                <input
                  id="location"
                  type="text"
                  placeholder="Enter a place or location"
                  value={location}
                  onChange={(event) =>
                    setLocation(event.target.value)
                  }
                  maxLength={255}
                  required
                />
              </div>

              <div className="public-form-field">
                <label htmlFor="receiverMessage">
                  A little note (optional)
                </label>
                <textarea
                  id="receiverMessage"
                  placeholder="Anything you'd like to say..."
                  value={receiverMessage}
                  onChange={(event) =>
                    setReceiverMessage(event.target.value)
                  }
                  rows={3}
                  maxLength={1000}
                />
              </div>

              {error && (
                <p className="public-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="confirm-date-button"
                disabled={submitting}
              >
                {submitting ? (
                  "Sending your response..."
                ) : (
                  <>
                    <Send size={17} />
                    Confirm our date
                  </>
                )}
              </button>

              <button
                type="button"
                className="cancel-date-button"
                onClick={() => {
                  setShowDateForm(false);
                  setError("");
                }}
                disabled={submitting}
              >
                Go back
              </button>
            </form>
          </div>

        ) : (
          /* YES AND RUNAWAY NO */
          <div className="public-response-actions">
            <p className="response-question">
              So, what do you say?
            </p>

            {error && (
              <p className="public-error" role="alert">
                {error}
              </p>
            )}

            <div
              className="public-response-buttons"
              ref={buttonAreaRef}
            >
              <button
                type="button"
                className="accept-invitation-button"
                onClick={handleAccept}
                disabled={submitting}
              >
                <Heart size={18} fill="currentColor" />
                Yes, I'd love to!
              </button>

              <button
                ref={noButtonRef}
                type="button"
                className="decline-invitation-button"
                onPointerEnter={moveNoButton}
                onPointerDown={(event) => {
                  if (event.pointerType === "touch") {
                    event.preventDefault();
                    moveNoButton();
                  }
                }}
                onClick={moveNoButton}
                onFocus={moveNoButton}
                style={
                  noPosition
                    ? {
                        left: `${noPosition.x}px`,
                        top: `${noPosition.y}px`,
                        right: "auto",
                      }
                    : undefined
                }
              >
                No, thank you
              </button>
            </div>

            <p className="no-button-hint">
              Try catching the No button! 😉
            </p>
          </div>
        )}

        <div className="public-footer">
          Made with <Heart size={13} fill="currentColor" /> and a little magic ♡
        </div>
      </main>
    </div>
  );
}
