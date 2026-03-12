import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { useAppState } from "../context/AppStateContext";
import "../styles/teacher.css";

export default function TeacherLayout() {
  const { logout, currentUser, notifications, resolveDutyLeaveRequest } = useAppState();
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [approvalHoursById, setApprovalHoursById] = useState({});
  const navigate = useNavigate();

  const visibleNotifications = useMemo(
    () =>
      notifications.filter(
        (item) =>
          (!item.targetRole || item.targetRole === "teacher") &&
          (!item.targetUserId || item.targetUserId === currentUser?.id)
      ),
    [notifications, currentUser]
  );

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleResolve = (item, decision) => {
    const requestedHours = Number(item?.meta?.requestedHours ?? 0);
    let approvedHours = requestedHours;

    if (decision === "accepted") {
      if (requestedHours > 1) {
        approvedHours = Number(approvalHoursById[item.id] ?? requestedHours);
      }
      if (!approvedHours || approvedHours < 1) return;
    } else {
      approvedHours = 0;
    }

    resolveDutyLeaveRequest({
      notificationId: item.id,
      decision,
      approvedHours
    });
  };

  return (
    <div className="teacher-container">
      <nav className="teacher-navbar">
        <div className="logo-wrapper">
          <div className="logo-short">F.A.C.E</div>
          <div className="logo-long">Facial Attendance Control Engine</div>
        </div>

        <ul className="teacher-nav-links">
          <li>
            <NavLink to="/teacher/home">Home</NavLink>
          </li>
          <li>
            <NavLink to="/teacher/attendance">Attendance</NavLink>
          </li>
          <li>
            <NavLink to="/teacher/students">Students List</NavLink>
          </li>
          <li>
            <NavLink to="/teacher/manual">Manual Attendance</NavLink>
          </li>
        </ul>

        <div className="navbar-actions">
          <div className="notifications-wrapper">
            <div
              className="notification-icon"
              onClick={() => setNotificationsOpen((prev) => !prev)}
            >
              🔔
            </div>
            {visibleNotifications.some((item) => item.status === "pending" || item.status === "new") && (
              <span className="notification-badge" />
            )}

            {notificationsOpen && (
              <div className="notifications-menu">
                <p className="menu-title">Notifications</p>
                {visibleNotifications.length === 0 ? (
                  <p className="notification-empty">No notifications.</p>
                ) : (
                  visibleNotifications.slice(0, 8).map((item) => {
                    const isDutyRequest = item.type === "duty_leave_request";
                    const isPending = item.status === "pending";
                    const requestedHours = Number(item?.meta?.requestedHours ?? 0);

                    return (
                      <div key={item.id} className="notification-item">
                        <p>{item.message}</p>

                        {isDutyRequest && isPending && (
                          <div className="notification-actions">
                            {requestedHours > 1 && (
                              <select
                                className="notification-hours"
                                value={approvalHoursById[item.id] ?? requestedHours}
                                onChange={(event) =>
                                  setApprovalHoursById((prev) => ({
                                    ...prev,
                                    [item.id]: Number(event.target.value)
                                  }))
                                }
                              >
                                {Array.from({ length: requestedHours }, (_, index) => index + 1).map(
                                  (hour) => (
                                    <option key={hour} value={hour}>
                                      {hour} hour{hour > 1 ? "s" : ""}
                                    </option>
                                  )
                                )}
                              </select>
                            )}
                            <button
                              type="button"
                              className="notif-btn accept-btn"
                              onClick={() => handleResolve(item, "accepted")}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="notif-btn reject-btn"
                              onClick={() => handleResolve(item, "rejected")}
                            >
                              Reject
                            </button>
                          </div>
                        )}

                        {isDutyRequest && item.status === "accepted" && (
                          <p className="notification-state accepted-state">
                            Accepted ({item.resolvedHours ?? 0} hour(s))
                          </p>
                        )}
                        {isDutyRequest && item.status === "rejected" && (
                          <p className="notification-state rejected-state">Rejected</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="profile-wrapper">
            <div className="profile-icon" onClick={() => setOpen((prev) => !prev)}>
              👤
            </div>

            {open && (
              <div className="profile-menu">
                <p>{currentUser?.name}</p>
                <p>{currentUser?.email}</p>
                <p className="logout" onClick={handleLogout}>
                  Logout
                </p>
              </div>
            )}
          </div>
        </div>
      </nav>

      <div className="teacher-page-content">
        <Outlet />
      </div>
    </div>
  );
}
