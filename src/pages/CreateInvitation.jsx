
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  Copy,
  Check,
  ArrowLeft,
  Sparkles,
  Link2,
  ExternalLink,
} from "lucide-react";

import { apiRequest } from "../services/api";
import "../styles/CreateInvitation.css";

export default function CreateInvitation() {
  const navigate = useNavigate();

  const [receiverName, setReceiverName] = useState("");
  const [personalMessage, setPersonalMessage] = useState("");
  const [invitationLink, setInvitationLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // CREATE INVITATION
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const trimmedName = receiverName.trim();
    const trimmedMessage = personalMessage.trim();

    if (trimmedName.length < 1) {
      setError("Please enter the recipient's name.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("The recipient's name cannot exceed 100 characters.");
      return;
    }

    setError("");
    setLoading(true);
    setInvitationLink("");
    setCopied(false);

    try {
      const invitation = await apiRequest("/invitations", {
        method: "POST",
        body: JSON.stringify({
          receiver_name: trimmedName,
          personal_message: trimmedMessage || null,
        }),
      });

      if (!invitation.invitation_code) {
        throw new Error(
          "The invitation was created, but no invitation link was returned."
        );
      }

      const link =
        `${window.location.origin}/invite/${invitation.invitation_code}`;

      setReceiverName(trimmedName);
      setPersonalMessage(trimmedMessage);
      setInvitationLink(link);
    } catch (err) {
      setError(err.message || "Could not create your invitation.");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // COPY INVITATION LINK
  // --------------------------------------------------

  const handleCopy = async () => {
    if (!invitationLink) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(invitationLink);
      } else {
        const temporaryInput = document.createElement("textarea");

        temporaryInput.value = invitationLink;
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";

        document.body.appendChild(temporaryInput);
        temporaryInput.select();

        const successful = document.execCommand("copy");

        document.body.removeChild(temporaryInput);

        if (!successful) {
          throw new Error("Copy failed.");
        }
      }

      setCopied(true);
      setError("");

      setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      setError(
        "Unable to copy automatically. Please select and copy the link."
      );
    }
  };

  // --------------------------------------------------
  // CREATE ANOTHER INVITATION
  // --------------------------------------------------

  const handleCreateAnother = () => {
    setReceiverName("");
    setPersonalMessage("");
    setInvitationLink("");
    setCopied(false);
    setError("");
  };

  // --------------------------------------------------
  // RENDER PAGE
  // --------------------------------------------------

  return (
    <div className="create-page">
      <header className="create-header">
        <button
          className="back-button"
          onClick={() => navigate("/dashboard")}
          type="button"
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <div className="create-logo">
          <Heart size={21} fill="currentColor" />
          LoveNote ♡
        </div>

        <div className="header-spacer" />
      </header>

      <main className="create-container">
        <div className="create-decoration decoration-one">♡</div>
        <div className="create-decoration decoration-two">✦</div>

        <section className="create-card">
          <div className="create-icon">
            <span>💌</span>
          </div>

          <p className="create-eyebrow">
            A LITTLE SOMETHING SPECIAL
          </p>

          <h1>Create an invitation</h1>

          <p className="create-description">
            Someone deserves a sweet surprise. Let's make one!
          </p>

          {!invitationLink ? (
            <form onSubmit={handleSubmit} className="create-form">
              <div className="create-field">
                <label htmlFor="receiverName">
                  Who are you inviting?
                </label>

                <input
                  id="receiverName"
                  type="text"
                  placeholder="Enter their name"
                  value={receiverName}
                  onChange={(event) =>
                    setReceiverName(event.target.value)
                  }
                  maxLength={100}
                  autoComplete="off"
                  required
                />
              </div>

              <div className="create-field">
                <label htmlFor="personalMessage">
                  Write a little personal message
                  <span> (Optional)</span>
                </label>

                <textarea
                  id="personalMessage"
                  placeholder="Hey! I have something special planned for you..."
                  value={personalMessage}
                  onChange={(event) =>
                    setPersonalMessage(event.target.value)
                  }
                  rows={5}
                  maxLength={1000}
                />

                <span className="character-count">
                  {personalMessage.length}/1000
                </span>
              </div>

              {error && (
                <p className="create-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="generate-button"
                disabled={loading}
              >
                {loading ? (
                  "Creating your invitation..."
                ) : (
                  <>
                    <Sparkles size={18} />
                    Generate invitation link
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="generated-section">
              <div className="generated-success">
                <span>🎀</span>

                <h2>Your invitation is ready!</h2>

                <p>
                  Share this special link with {receiverName}.
                  They can open it without logging in.
                </p>
              </div>

              <div className="generated-link-box">
                <Link2 size={18} />

                <input
                  type="text"
                  value={invitationLink}
                  readOnly
                  aria-label="Invitation link"
                  onFocus={(event) => event.target.select()}
                />
              </div>

              {error && (
                <p className="create-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="copy-link-button"
                onClick={handleCopy}
                type="button"
              >
                {copied ? (
                  <Check size={18} />
                ) : (
                  <Copy size={18} />
                )}

                {copied ? "Copied!" : "Copy invitation link"}
              </button>

              <a
                href={invitationLink}
                target="_blank"
                rel="noreferrer"
                className="back-to-dashboard-button preview-link"
              >
                Preview invitation
                <ExternalLink size={15} />
              </a>

              <button
                className="create-another-button"
                onClick={handleCreateAnother}
                type="button"
              >
                Create another invitation
              </button>

              <button
                className="back-to-dashboard-button"
                onClick={() => navigate("/dashboard")}
                type="button"
              >
                Back to dashboard
              </button>
            </div>
          )}

          <p className="create-footer">
            Made with <Heart size={13} fill="currentColor" /> and love ♡
          </p>
        </section>
      </main>
    </div>
  );
}
