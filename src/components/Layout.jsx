import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Layout.css";

export default function Layout({ children, showReceiptNav }) {
  const { userProfile, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="layout">
      {showReceiptNav && (
        <nav className="layout-nav">
          <Link to="/receipt">Receipt</Link>
          {userProfile?.role === "admin" && <Link to="/admin">Admin</Link>}
          <button type="button" onClick={handleLogout} className="layout-logout">
            Log out
          </button>
        </nav>
      )}
      <main className="layout-main">{children}</main>
    </div>
  );
}
