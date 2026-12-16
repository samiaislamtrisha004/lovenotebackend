
import { useEffect, useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  Plus,
  LogOut,
  Bell,
  CalendarHeart,
  CheckCircle,
  Clock,
  XCircle,
  Mail,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  MapPin,
  CalendarDays,
  ArrowRight,
  CheckCheck,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import "../styles/Dashboard.css";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [invitations, setInvitations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [confirmations, setConfirmations] = useState({});
  const [copiedCode, setCopiedCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const notificationRef = useRef(null);

  const recentInvitation = invitations[0];
  const recentNotifications = notifications.slice(0, 5);

  // CLOSE DROPDOWN WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  // LOAD DASHBOARD DATA
  const loadDashboard = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);

    try {
      const [invitationData, notificationData, unreadData] =
        await Promise.all([
          apiRequest("/dashboard/invitations"),
          apiRequest("/dashboard/notifications"),
          apiRequest("/dashboard/notifications/unread-count"),
        ]);

      const invitationList = Array.isArray(invitationData)
        ? invitationData
        : invitationData.invitations || [];

      const notificationList = Array.isArray(notificationData)
        ? notificationData
        : notificationData.notifications || [];

      invitationList.sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );

      notificationList.sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );

      setInvitations(invitationList);
      setNotifications(notificationList);

      setUnreadCount(
        typeof unreadData === "number"
          ? unreadData
          : unreadData.unread_count ?? unreadData.count ?? 0
      );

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
      setError("");
    } catch (err) {
      setError(err.message || "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);

    const interval = setInterval(() => {
      loadDashboard(false);
    }, 15000);

    return () => clearInterval(interval);
  }, [loadDashboard]);

  // LOGOUT
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // MARK ONE NOTIFICATION AS READ
  const handleMarkRead = async (notificationId) => {
    try {
      await apiRequest(
        `/dashboard/notifications/${notificationId}/read`,
        { method: "PATCH" }
      );

      await loadDashboard(false);
    } catch (err) {
      setError(err.message || "Could not update notification.");
    }
  };

  // MARK ALL NOTIFICATIONS AS READ
  const handleMarkAllRead = async () => {
    const unreadNotifications = notifications.filter(
      (notification) => !notification.is_read
    );

    if (unreadNotifications.length === 0 || markingAllRead) {
      return;
    }

    setMarkingAllRead(true);
    setError("");

    try {
      await Promise.all(
        unreadNotifications.map((notification) =>
          apiRequest(
            `/dashboard/notifications/${notification.id}/read`,
            { method: "PATCH" }
          )
        )
      );

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          is_read: true,
        }))
      );

      setUnreadCount(0);

      await loadDashboard(false);
    } catch (err) {
      setError(err.message || "Could not mark all notifications as read.");
      await loadDashboard(false);
    } finally {
      setMarkingAllRead(false);
    }
  };

  // COPY INVITATION LINK
  const handleCopyLink = async (invitationCode) => {
    const invitationLink =
      `${window.location.origin}/invite/${invitationCode}`;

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

        if (!successful) throw new Error("Copy failed.");
      }

      setCopiedCode(invitationCode);

      setTimeout(() => {
        setCopiedCode((current) =>
          current === invitationCode ? "" : current
        );
      }, 2000);
    } catch {
      setError("Unable to copy the invitation link.");
    }
  };

  // INVITATION STATISTICS
  const pendingCount = invitations.filter(
    (item) => item.status === "pending"
  ).length;

  const acceptedCount = invitations.filter(
    (item) => item.status === "accepted"
  ).length;

  const declinedCount = invitations.filter(
    (item) => item.status === "declined"
  ).length;

  const getStatusIcon = (status) => {
    if (status === "accepted") return <CheckCircle size={16} />;
    if (status === "declined") return <XCircle size={16} />;
    return <Clock size={16} />;
  };

  // DATE FORMATTING
  const formatDate = (date) => {
    if (!date) return "";

    const datePart = String(date).slice(0, 10);
    const [year, month, day] = datePart.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
      undefined,
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  };

  const formatTime = (time) => {
    if (!time) return "";

    const [hours, minutes] = String(time).split(":").map(Number);
    const date = new Date();

    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // OPEN FULL NOTIFICATIONS PAGE
  const openAllNotifications = () => {
    setShowNotifications(false);
    navigate("/notifications");
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-logo">
          <span className="logo-heart">
            <Heart size={22} fill="currentColor" />
          </span>
          <span>LoveNote</span>
          <span className="logo-sparkle">♡</span>
        </div>

        <div className="header-right">
          {/* NOTIFICATION BELL */}
          <div className="notification-wrapper" ref={notificationRef}>
            <button
              className="notification-indicator"
              onClick={() =>
                setShowNotifications((previous) => !previous)
              }
              type="button"
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={showNotifications}
            >
              <Bell size={19} />

              {unreadCount > 0 && (
                <span className="notification-count">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="notification-dropdown">
                <div className="notification-dropdown-header">
                  <div>
                    <h3>Notifications</h3>
                    {unreadCount > 0 && (
                      <span>{unreadCount} unread</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={openAllNotifications}
                  >
                    See All
                    <ArrowRight size={14} />
                  </button>
                </div>

                {/* MARK ALL AS READ */}
                {unreadCount > 0 && (
                  <div className="notification-mark-all-wrapper">
                    <button
                      type="button"
                      className="notification-mark-all-button"
                      onClick={handleMarkAllRead}
                      disabled={markingAllRead}
                    >
                      <CheckCheck size={15} />
                      {markingAllRead
                        ? "Marking..."
                        : "Mark all as read"}
                    </button>
                  </div>
                )}

                {notifications.length === 0 ? (
                  <div className="notification-dropdown-empty">
                    <span>💌</span>
                    <p>No notifications yet!</p>
                  </div>
                ) : (
                  <div className="notification-dropdown-list">
                    {recentNotifications.map((notification) => (
                      <div
                        className={`notification-dropdown-item ${
                          notification.is_read ? "read" : "unread"
                        }`}
                        key={notification.id}
                      >
                        <div className="dropdown-notification-main">
                          <span className="dropdown-notification-icon">
                            💌
                          </span>

                          <span className="dropdown-notification-content">
                            <strong>{notification.title}</strong>
                            <span>{notification.message}</span>
                            <small>
                              {formatDate(notification.created_at)}
                            </small>
                          </span>

                          {!notification.is_read && (
                            <span className="dropdown-unread-dot" />
                          )}
                        </div>

                        {/* INDIVIDUAL MARK AS READ BUTTON */}
                        {!notification.is_read && (
                          <div className="dropdown-notification-actions">
                            <button
                              type="button"
                              className="dropdown-mark-read-button"
                              onClick={() =>
                                handleMarkRead(notification.id)
                              }
                            >
                              <Check size={14} />
                              Mark as read
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-container">
        <section className="welcome-section">
          <div>
            <p className="welcome-eyebrow">
              YOUR LITTLE CORNER OF LOVE ♡
            </p>

            <h1>
              Hello, {user?.name || "there"}!
              <span className="welcome-heart"> ♡</span>
            </h1>

            <p className="welcome-description">
              Make someone's day a little more special.
            </p>
          </div>

          <div className="welcome-decoration">💌</div>
        </section>

        {error && (
          <div className="dashboard-error">
            {error}
            <button
              type="button"
              onClick={() => loadDashboard(true)}
            >
              Try again
            </button>
          </div>
        )}

        <section className="dashboard-actions">
          <div>
            <h2>Your invitations</h2>
            <p>
              Every invitation is a little memory waiting to happen.
            </p>
          </div>

          <button
            className="create-invitation-button"
            onClick={() => navigate("/create-invitation")}
            type="button"
          >
            <Plus size={19} />
            Create invitation
          </button>
        </section>

        {/* STATISTICS */}
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon pink">
              <Mail size={21} />
            </div>
            <div>
              <p>Total invitations</p>
              <h3>{invitations.length}</h3>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon peach">
              <Clock size={21} />
            </div>
            <div>
              <p>Waiting for reply</p>
              <h3>{pendingCount}</h3>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <CheckCircle size={21} />
            </div>
            <div>
              <p>Accepted</p>
              <h3>{acceptedCount}</h3>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon lavender">
              <XCircle size={21} />
            </div>
            <div>
              <p>Declined</p>
              <h3>{declinedCount}</h3>
            </div>
          </div>
        </section>

        {/* DASHBOARD CONTENT */}
        <section className="dashboard-content-grid">
          {/* RECENT INVITATION */}
          <div className="dashboard-panel invitations-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <CalendarHeart size={20} />
                  Recent invitation
                </h2>
                <p>Your most recently created invitation.</p>
              </div>

              <div className="panel-heading-actions">
                <button
                  type="button"
                  className="section-see-all"
                  onClick={() => navigate("/invitations")}
                >
                  See All
                  <ArrowRight size={15} />
                </button>

                <button
                  className="refresh-button"
                  onClick={() => loadDashboard(true)}
                  title="Refresh"
                  type="button"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="empty-state">
                Loading your invitation... ♡
              </div>
            ) : !recentInvitation ? (
              <div className="empty-state">
                <div className="empty-illustration">💌</div>
                <h3>No invitations yet!</h3>
                <p>
                  Create your first invitation and make someone smile.
                </p>

                <button
                  onClick={() => navigate("/create-invitation")}
                  className="empty-create-button"
                  type="button"
                >
                  <Plus size={17} />
                  Create your first invitation
                </button>
              </div>
            ) : (
              <div className="invitation-list">
                {(() => {
                  const invitation = recentInvitation;
                  const confirmation = confirmations[invitation.id];

                  return (
                    <div className="invitation-item">
                      <div className="invitation-avatar">💗</div>

                      <div className="invitation-info">
                        <h3>
                          Date invitation for {invitation.receiver_name}
                        </h3>

                        <p>
                          Created {formatDate(invitation.created_at)}
                        </p>

                        {invitation.personal_message && (
                          <p className="recent-personal-message">
                            “{invitation.personal_message}”
                          </p>
                        )}
                      </div>

                      <span
                        className={`invitation-status ${invitation.status}`}
                      >
                        {getStatusIcon(invitation.status)}
                        {invitation.status}
                      </span>

                      {confirmation && (
                        <div className="dashboard-confirmation">
                          <strong>
                            Your date is confirmed! ♡
                          </strong>

                          <p>
                            <CalendarDays size={13} />
                            {formatDate(confirmation.selected_date)}
                          </p>

                          <p>
                            <Clock size={13} />
                            {formatTime(confirmation.selected_time)}
                          </p>

                          <p>
                            <MapPin size={13} />
                            {confirmation.location}
                          </p>

                          {confirmation.receiver_message && (
                            <p>
                              “{confirmation.receiver_message}”
                            </p>
                          )}
                        </div>
                      )}

                      <div className="invitation-links">
                        <button
                          type="button"
                          className="mark-read-button"
                          onClick={() =>
                            handleCopyLink(invitation.invitation_code)
                          }
                        >
                          {copiedCode === invitation.invitation_code ? (
                            <>
                              <Check size={14} />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy size={14} />
                              Copy invitation link
                            </>
                          )}
                        </button>

                        <a
                          href={`/invite/${invitation.invitation_code}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Preview invitation
                          <ExternalLink size={13} />
                        </a>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* RECENT NOTIFICATIONS */}
          <div className="dashboard-panel notifications-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <Bell size={20} />
                  Notifications

                  {unreadCount > 0 && (
                    <span className="panel-unread-count">
                      {unreadCount}
                    </span>
                  )}
                </h2>

                <p>
                  Your latest invitation responses and updates.
                </p>
              </div>

              <button
                type="button"
                className="section-see-all"
                onClick={() => navigate("/notifications")}
              >
                See All
                <ArrowRight size={15} />
              </button>
            </div>

            {loading ? (
              <div className="empty-state">
                Loading notifications...
              </div>
            ) : recentNotifications.length === 0 ? (
              <div className="empty-state notification-empty">
                <div className="empty-illustration">🔔</div>
                <h3>All quiet here!</h3>
                <p>
                  You'll see responses to your invitations here.
                </p>
              </div>
            ) : (
              <div className="notification-list">
                {recentNotifications.map((notification) => (
                  <div
                    className={`notification-item ${
                      notification.is_read ? "read" : "unread"
                    }`}
                    key={notification.id}
                  >
                    <div className="notification-icon">💌</div>

                    <div className="notification-info">
                      <h3>{notification.title}</h3>
                      <p>{notification.message}</p>

                      <span>
                        {formatDate(notification.created_at)}
                      </span>

                      {!notification.is_read && (
                        <button
                          className="mark-read-button"
                          onClick={() =>
                            handleMarkRead(notification.id)
                          }
                          type="button"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <footer className="dashboard-footer">
          Made with <Heart size={13} fill="currentColor" /> and a little magic ♡
        </footer>
      </main>
    </div>
  );
}
