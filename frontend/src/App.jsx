import { Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import ChatDashboard from './pages/ChatDashboard';
import { useAuthStore } from './store/useAuthStore';

export default function App() {
  const { token } = useAuthStore();

  return (
    <div className="antialiased bg-canvas min-h-screen text-ink font-sans selection:bg-primary selection:text-white">
      <Routes>
        <Route path="/" element={!token ? <AuthPage /> : <Navigate to="/chat" />} />
        <Route path="/chat" element={token ? <ChatDashboard /> : <Navigate to="/" />} />
      </Routes>
    </div>
  );
}