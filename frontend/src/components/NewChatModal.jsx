import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, UserPlus, Loader2 } from 'lucide-react';
import api from '../services/api';

export default function NewChatModal({ isOpen, onClose, onSelectChat }) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creatingId, setCreatingId] = useState(null);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/users?search=${encodeURIComponent(query)}`);
        setUsers(Array.isArray(data) ? data : data.users || []);
      } catch (err) {
        console.error('Failed to search users:', err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const handleStartChat = async (userId) => {
    setCreatingId(userId);
    try {
      const { data } = await api.post('/chats', { userId });
      const chatObj = data.chat || data;
      onSelectChat(chatObj);
      onClose();
    } catch (err) {
      console.error('Failed to create/access chat:', err);
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-md bg-surface rounded-3xl border border-line shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-primary flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">New Conversation</h3>
                  <p className="text-xs text-muted">Search users to start chatting</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4 border-b border-line/60">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type a name or email..."
                  className="w-full bg-surface-alt border border-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
              </div>
            </div>

            {/* Results List */}
            <div className="max-h-72 overflow-y-auto p-3 space-y-1.5">
              {loading ? (
                <div className="py-10 flex justify-center text-primary">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : users.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No matching users found.</p>
              ) : (
                users.map((u) => {
                  const uid = u._id || u.id;
                  return (
                    <button
                      key={uid}
                      disabled={creatingId === uid}
                      onClick={() => handleStartChat(uid)}
                      className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-sky-50/70 border border-transparent hover:border-sky-200/70 transition-all cursor-pointer text-left"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-primary-deep text-white font-bold flex items-center justify-center flex-shrink-0">
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-ink truncate">{u.name}</h4>
                          <p className="text-xs text-muted truncate">{u.email}</p>
                        </div>
                      </div>
                      {creatingId === uid ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      ) : (
                        <span className="text-xs font-semibold text-primary px-2.5 py-1 rounded-lg bg-sky-50">
                          Chat
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}