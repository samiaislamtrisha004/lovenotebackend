
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  Heart,
  LoaderCircle,
  Mail,
} from "lucide-react";
import { apiRequest } from "../services/api";
import "./Notifications.css";

export default function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/dashboard/notifications");

      const data = Array.isArray(response)
        ? response
        : response?.notifications || response?.data || [];

      setNotifications(data);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  function isUnread(notification) {
    return notification.is_read === false ||
      notification.is_read === 0 ||
      notification.read === false;
  }

  async function markAsRead(id) {
    try {
      await apiRequest(`/dashboard/notifications/${id}/read`, {
        method: "PATCH",
      });

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, is_read: true, read: true }
            : notification
        )
      );
    } catch (err) {
      setError(err.message || "Unable to mark notification as read.");
    }
  }

  async function markAllAsRead() {
    const unreadNotifications = notifications.filter(isUnread);

    if (unreadNotifications.length === 0) return;

    try {
      setMarkingAll(true);
      setError("");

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
          read: true,
        }))
      );
    } catch (err) {
      setError(err.message || "Unable to mark all notifications as read.");
      await loadNotifications();
    } finally {
      setMarkingAll(false);
    }
  }

  function formatDate(dateValue) {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  const unreadCount = notifications.filter(isUnread).length;

  return (
    <div className="notifications-page">
      <header className="notifications-header">
        <button
          className="notifications-back"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="notifications-heading">
          <div className="notifications-heading-icon">
            <Bell size={25} />
          </div>

          <div>
            <h1>Notifications</h1>
            <p>All your special updates in one place.</p>
          </div>
        </div>
      </header>

      <main className="notifications-content">
        <div className="notifications-toolbar">
          <div>
            <h2>Your Notifications</h2>
            <p>
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                : "You're all caught up!"}
            </p>
          </div>

          <button
            className="mark-all-button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0 || markingAll}
          >
            {markingAll ? (
              <LoaderCircle size={16} className="notification-spin" />
            ) : (
              <CheckCheck size={17} />
            )}
            Mark all as read
          </button>
        </div>

        {error && <div className="notifications-error">{error}</div>}

        {loading ? (
          <div className="notifications-state">
            <LoaderCircle size={30} className="notification-spin" />
            <p>Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="notifications-empty">
            <div className="notifications-empty-icon">
              <Heart size={35} />
            </div>
            <h2>No notifications yet</h2>
            <p>
              When someone responds to your invitation, updates will appear
              here.
            </p>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((notification) => {
              const unread = isUnread(notification);

              return (
                <article
                  className={`notification-card ${unread ? "unread" : "read"}`}
                  key={notification.id}
                >
                  <div className="notification-icon">
                    {unread ? <Bell size={20} /> : <Mail size={20} />}
                  </div>

                  <div className="notification-details">
                    <div className="notification-title-row">
                      <h3>
                        {notification.title || "Invitation Update"}
                      </h3>

                      {unread && (
                        <span className="notification-new-label">New</span>
                      )}
                    </div>

                    <p className="notification-description">
                      {notification.message ||
                        notification.content ||
                        "You have a new update."}
                    </p>

                    <span className="notification-date">
                      {formatDate(
                        notification.created_at || notification.timestamp
                      )}
                    </span>
                  </div>

                  {unread && (
                    <button
                      className="notification-read-button"
                      onClick={() => markAsRead(notification.id)}
                      title="Mark as read"
                      aria-label="Mark as read"
                    >
                      <Check size={18} />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
