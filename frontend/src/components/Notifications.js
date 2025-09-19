import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNotifications, updateNotification } from '../api/data';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState(null);

  const navigate = useNavigate();

  const fetchNotifications = async () => {
    setLoading(true);
    setNotificationsError(null);
    try {
      const response = await getNotifications();

      const sortedData = response.data.sort((a, b) => {
          return new Date(b.created_at) - new Date(a.created_at);
        }
      );

      setNotifications(sortedData);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setNotificationsError('Unable to load notifications. Please try again later.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchNotifications()
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      const notify = notifications.find(n => n.id === id);
      if (!notify.is_read) {
        const response = await updateNotification(id);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === response.data.id ? { ...n, is_read: true } : n
          )
        );
      }
      navigate("/grocery");
    } catch (error) {
      console.error('Error marking notification as read:', error);
      setNotificationsError('Unable to mark notification as read. Please try again later.');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      notifications.forEach(async (notification) => {
        if (!notification.is_read) {
          await updateNotification(notification.id);
        }
      });
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: true }))
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      setNotificationsError('Unable to mark all notifications as read. Please try again later.');
    }
  };

  const formatDateTime = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);

    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      const diffMs = now - date;
      const diffMinutes = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMinutes / 60);

      if (diffMinutes < 1) return 'Just now';
      if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    }

    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="container my-5">
      <div className="card shadow-lg rounded-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2 className="mb-0 text-dark">
              <i className="bi bi-bell-fill text-warning me-2"></i>
              Notifications
            </h2>
            <div className="d-flex gap-2">
              <button
                className="btn btn-secondary"
                onClick={handleMarkAllAsRead}
              >
                Mark all as read
              </button>
              <button
                className="btn btn-primary"
                onClick={fetchNotifications}
              >
                Refresh
              </button>
            </div>
          </div>

          {notificationsError && (
            <div className="alert alert-danger text-center">
              {notificationsError}
              <button
                className="btn btn-sm btn-light ms-2"
                onClick={fetchNotifications}
              >
                Retry
              </button>
            </div>
          )}

          {loading && !notificationsError && (
            <div className="alert text-center">Loading notifications...</div>
          )}

          {!loading && !notificationsError && notifications.length === 0 && (
            <div className="alert alert-warning text-center">
              No notifications available.
            </div>
          )}

          {!loading && !notificationsError && notifications.length > 0 && (
            <div className="list-group">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="position-relative border border-1 rounded d-flex justify-content-between align-items-center p-2 my-1"
                  onClick={() => handleMarkAsRead(notification.id)}
                  style={{ cursor: !notification.is_read ? 'pointer' : 'default' }}
                >
                  {!notification.is_read && (
                    <span
                      className="position-absolute top-0 start-0 translate-middle p-1 bg-success border border-light rounded-circle"
                      title="New"
                      style={{ width: '15px', height: '15px' }}
                    ></span>
                  )}

                  <div>
                    <div className="fw-bold">{notification.title}</div>
                    <small className="text-muted">{notification.message}</small>
                  </div>

                  {notification.created_at && (
                    <small className="text-muted ms-3">
                      {formatDateTime(notification.created_at)}
                    </small>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
