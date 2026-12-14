import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell.jsx';
import { Login } from './pages/Login.jsx';
import { Register } from './pages/Register.jsx';
import { Verify } from './pages/Verify.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Documents } from './pages/Documents.jsx';
import { Certifications } from './pages/Certifications.jsx';
import { Schedule } from './pages/Schedule.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { Spinner } from './components/ui.jsx';

function FullScreenLoader() {
  return (
    <div className="flex h-screen items-center justify-center text-fern-500">
      <Spinner size={24} />
    </div>
  );
}

/** Only signed-in people reach the app shell. */
function Protected({ children }) {
  const { isAuthenticated, booting } = useAuth();
  if (booting) return <FullScreenLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

/** Signed-in people have no reason to see the auth screens. */
function GuestOnly({ children }) {
  const { isAuthenticated, booting } = useAuth();
  if (booting) return <FullScreenLoader />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <Login />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <Register />
          </GuestOnly>
        }
      />
      <Route path="/verify" element={<Verify />} />

      <Route
        element={
          <Protected>
            <AppShell />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="library" element={<Documents />} />
        <Route path="certifications" element={<Certifications />} />
        <Route path="schedule" element={<Schedule />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
