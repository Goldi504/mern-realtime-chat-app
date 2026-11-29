import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, MessageCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import api from '../services/api';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const extractAuthData = (responseData) => {
    const body = responseData?.data || responseData;
    const token = body?.token || body?.accessToken || responseData?.token;
    const rawUser = body?.user || (body?._id ? body : null);

    const user = rawUser
      ? {
          ...rawUser,
          avatar: rawUser.profilePic || rawUser.avatar || rawUser.pic || '',
        }
      : null;

    return { token, user, success: responseData?.success || Boolean(user) };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : formData;

      const { data } = await api.post(endpoint, payload);
      let { token, user, success } = extractAuthData(data);

      // If /auth/register created the user without returning a token, auto-login immediately
      if (!isLogin && !token) {
        const loginRes = await api.post('/auth/login', {
          email: formData.email,
          password: formData.password,
        });
        const loginAuth = extractAuthData(loginRes.data);
        token = loginAuth.token;
        user = loginAuth.user || user;
        success = loginAuth.success || success;
      }

      if (!token && !success) {
        setError('Login failed. Please check your credentials.');
        return;
      }

      // Use 'cookie-session' when backend authenticates via HTTP-only cookies
      login(
        user || { name: formData.name || 'User', email: formData.email },
        token || 'cookie-session'
      );
      navigate('/chat');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Authentication failed. Check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-canvas flex items-center justify-center overflow-hidden p-4">
      <div className="absolute -top-10 -left-10 w-80 h-80 bg-sky-300/40 rounded-full filter blur-3xl animate-blob"></div>
      <div className="absolute top-10 -right-10 w-80 h-80 bg-blue-300/40 rounded-full filter blur-3xl animate-blob"></div>
      <div className="absolute -bottom-12 left-1/3 w-80 h-80 bg-emerald-200/50 rounded-full filter blur-3xl animate-blob"></div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="bg-surface/90 backdrop-blur-xl p-8 rounded-3xl border border-line shadow-soft">
          <div className="flex justify-center mb-5">
            <motion.div
              whileHover={{ rotate: [0, -8, 8, 0], scale: 1.05 }}
              className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-primary-deep flex items-center justify-center text-white shadow-blue"
            >
              <MessageCircle className="w-7 h-7" />
            </motion.div>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl md:text-3xl font-extrabold text-ink tracking-tight mb-1.5">
              {isLogin ? 'Welcome Back' : 'Create Your Account'}
            </h1>
            <p className="text-muted text-sm">
              {isLogin
                ? 'Sign in to continue your real-time conversations.'
                : 'Join now and start messaging friends instantly.'}
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-center space-x-2 text-red-600 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1.5"
                >
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted ml-1">
                    Full Name
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted group-focus-within:text-primary transition-colors" />
                    <input
                      type="text"
                      required
                      placeholder="Goldi Kumari"
                      className="w-full bg-surface-alt border border-line rounded-xl py-3 pl-11 pr-4 text-ink placeholder-slate-400 focus:outline-none focus:bg-surface focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted ml-1">
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted group-focus-within:text-primary transition-colors" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="w-full bg-surface-alt border border-line rounded-xl py-3 pl-11 pr-4 text-ink placeholder-slate-400 focus:outline-none focus:bg-surface focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted ml-1">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted group-focus-within:text-primary transition-colors" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="w-full bg-surface-alt border border-line rounded-xl py-3 pl-11 pr-4 text-ink placeholder-slate-400 focus:outline-none focus:bg-surface focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.015, y: -1 }}
              whileTap={{ scale: 0.985 }}
              disabled={loading}
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-primary-deep hover:brightness-105 disabled:opacity-70 text-white rounded-xl py-3.5 px-4 font-semibold flex items-center justify-center space-x-2 shadow-blue transition-all mt-2 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </motion.button>
          </form>

          <div className="mt-6 pt-5 border-t border-line text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-muted hover:text-ink transition-colors text-sm cursor-pointer"
            >
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span className="text-primary font-semibold ml-1 hover:underline">
                {isLogin ? 'Sign up' : 'Log in'}
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}