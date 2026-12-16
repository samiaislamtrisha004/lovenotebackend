
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  CalendarDays,
  Clock,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import { apiRequest } from "../services/api";
import "./AllInvitations.css";

export default function AllInvitations() {
  const navigate = useNavigate();

  const [invitations, setInvitations] = useState([]);
  const [confirmations, setConfirmations] = useState({});
  const [activeTab, setActiveTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  useEffect(() => {
    loadInvitations();
  }, []);

  async function loadInvitations() {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/dashboard/invitations");

      const invitationList = Array.isArray(response)
        ? response
        : response?.invitations || [];

      setInvitations(invitationList);

      const acceptedInvitations = invitationList.filter(
        (item) => item.status === "accepted"
      );

      const confirmationResults = await Promise.all(
        acceptedInvitations.map(async (invitation) => {
          try {
            const confirmation = await apiRequest(
              `/dashboard/invitations/${invitation.id}/confirmation`
            );

            return [invitation.id, confirmation];
          } catch {
            return [invitation.id, null];
          }
        })
      );

      setConfirmations(Object.fromEntries(confirmationResults));
    } catch (err) {
      setError(err.message || "Could not load your invitations.");
    } finally {
      setLoading(false);
    }
  }

  function formatDate(dateValue) {
    if (!dateValue) return "Date not selected";

    const datePart = String(dateValue).slice(0, 10);
    const [year, month, day] = datePart.split("-").map(Number);

    if (!year || !month || !day) return "Date not available";

    return new Date(year, month - 1, day).toLocaleDateString(
      undefined,
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  function formatTime(timeValue) {
    if (!timeValue) return "Time not selected";

    const [hours, minutes] = String(timeValue)
      .split(":")
      .map(Number);

    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
      return "Time not available";
    }

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function getFilteredInvitations() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return invitations.filter((invitation) => {
      if (activeTab === "All") return true;

      if (invitation.status !== "accepted") return false;

      const confirmation = confirmations[invitation.id];

      if (!confirmation?.selected_date) return false;

      const datePart = String(
        confirmation.selected_date
      ).slice(0, 10);

      const [year, month, day] = datePart.split("-").map(Number);
      const selectedDate = new Date(year, month - 1, day);

      if (Number.isNaN(selectedDate.getTime())) return false;

      if (activeTab === "Upcoming") {
        return selectedDate >= today;
      }

      if (activeTab === "Expired") {
        return selectedDate < today;
      }

      return true;
    });
  }

  async function handleCopyLink(code) {
    if (!code) return;

    const link = `${window.location.origin}/invite/${code}`;

    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(code);

      setTimeout(() => {
        setCopiedCode((current) =>
          current === code ? "" : current
        );
      }, 2000);
    } catch {
      setError("Unable to copy the invitation link.");
    }
  }

  function getStatusClass(status) {
    if (status === "accepted") return "accepted";
    if (status === "declined") return "declined";
    return "pending";
  }

  const filteredInvitations = getFilteredInvitations();

  return (
    <div className="all-invitations-page">
      <header className="all-invitations-header">
        <button
          className="all-invitations-back"
          onClick={() => navigate("/dashboard")}
          type="button"
        >
          <ArrowLeft size={18} />
          <span>Back to Dashboard</span>
        </button>

        <h1>
          <Heart size={25} fill="currentColor" />
          <span>All Invitations</span>
        </h1>

        <p>Every invitation and special memory in one place. ♡</p>
      </header>

      <main className="all-invitations-content">
        <div className="all-invitations-toolbar">
          <div className="invitation-tabs">
            {["All", "Upcoming", "Expired"].map((tab) => (
              <button
                key={tab}
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
                type="button"
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            className="invitations-refresh-button"
            onClick={loadInvitations}
            type="button"
            title="Refresh invitations"
          >
            <RefreshCw size={17} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="invitations-message">
            {error}
          </div>
        )}

        {loading ? (
          <div className="invitations-loading">
            <LoaderCircle size={30} className="loading-icon" />
            <p>Loading your invitations...</p>
          </div>
        ) : filteredInvitations.length === 0 ? (
          <div className="invitations-empty">
            <Heart size={42} />

            <h2>No invitations found</h2>

            <p>
              {activeTab === "Upcoming"
                ? "You don't have any upcoming confirmed dates."
                : activeTab === "Expired"
                ? "You don't have any past confirmed dates."
                : "Create your first invitation to see it here."}
            </p>

            <button
              onClick={() => navigate("/create-invitation")}
              type="button"
            >
              Create an Invitation
            </button>
          </div>
        ) : (
          <div className="all-invitations-grid">
            {filteredInvitations.map((invitation) => {
              const confirmation = confirmations[invitation.id];

              return (
                <article
                  className="all-invitation-card"
                  key={invitation.id}
                >
                  <div className="invitation-card-top">
                    <div className="invitation-heart">
                      <Heart size={21} fill="currentColor" />
                    </div>

                    <span
                      className={`invitation-status ${getStatusClass(
                        invitation.status
                      )}`}
                    >
                      {invitation.status}
                    </span>
                  </div>

                  <h2 className="invitation-card-title">
                    Date invitation for {invitation.receiver_name}
                  </h2>

                  <p className="invitation-recipient">
                    Created {formatDate(invitation.created_at)}
                  </p>

                  {invitation.personal_message && (
                    <p className="invitation-message">
                      "{invitation.personal_message}"
                    </p>
                  )}

                  {confirmation && (
                    <div className="invitation-confirmation">
                      <h3>
                        <Heart size={16} fill="currentColor" />
                        <span>Date confirmed!</span>
                      </h3>

                      <div className="confirmation-detail">
                        <CalendarDays size={16} />
                        <span>
                          {formatDate(confirmation.selected_date)}
                        </span>
                      </div>

                      <div className="confirmation-detail">
                        <Clock size={16} />
                        <span>
                          {formatTime(confirmation.selected_time)}
                        </span>
                      </div>

                      {confirmation.location && (
                        <div className="confirmation-detail">
                          <MapPin size={16} />
                          <span>{confirmation.location}</span>
                        </div>
                      )}

                      {confirmation.receiver_message && (
                        <p className="confirmation-message">
                          "{confirmation.receiver_message}"
                        </p>
                      )}
                    </div>
                  )}

                  <p className="invitation-created-date">
                    Invitation ID: {invitation.id}
                  </p>

                  <div className="invitation-card-actions">
                    {invitation.invitation_code && (
                      <>
                        <button
                          className="view-invitation-button"
                          onClick={() =>
                            window.open(
                              `/invite/${invitation.invitation_code}`,
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }
                          type="button"
                        >
                          <ExternalLink size={16} />
                          <span>Preview Invitation</span>
                        </button>

                        <button
                          className="copy-invitation-button"
                          onClick={() =>
                            handleCopyLink(invitation.invitation_code)
                          }
                          type="button"
                        >
                          {copiedCode === invitation.invitation_code ? (
                            <>
                              <Check size={16} />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={16} />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
