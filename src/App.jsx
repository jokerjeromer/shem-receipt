import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./components/Login";
import ReceiptForm from "./components/ReceiptForm";
import AdminDashboard from "./components/AdminDashboard";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import "./App.css";

function ProtectedRoute({ children, requireAdmin }) {
  const { user, userProfile, loading } = useAuth();
  if (loading) return <div className="app-loading">Loading…</div>;
  if (!user) return <Navigate to="/" replace />;
  if (!userProfile) return <div className="app-loading">No profile. Contact admin.</div>;
  if (requireAdmin && userProfile.role !== "admin") return <Navigate to="/receipt" replace />;
  return children;
}

function AppRoutes() {
  const { user, userProfile, loading } = useAuth();

  if (loading) return <div className="app-loading">Loading…</div>;

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  if (!userProfile) {
    return <div className="app-loading">User profile not found. Contact admin.</div>;
  }

  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Navigate to={userProfile.role === "admin" ? "/admin" : "/receipt"} replace />} />
        <Route
          path="/receipt"
          element={
            <ProtectedRoute>
              <Layout showReceiptNav>
                <ReceiptForm />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <Layout showReceiptNav>
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
