import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, X, Search, Loader2, Check } from 'lucide-react';
import api from '../services/api';

export default function GroupChatModal({ isOpen, onClose, onGroupCreated }) {
  const [groupName, setGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get(`/users?search=${encodeURIComponent(searchQuery)}`);
        setSearchResults(Array.isArray(data) ? data : data.users || []);
      } catch (err) {
        console.error('User search error:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, isOpen]);

  const toggleUser = (userToAdd) => {
    const id = userToAdd._id || userToAdd.id;
    const exists = selectedUsers.some((u) => (u._id || u.id) === id);
    if (exists) {
      setSelectedUsers((prev) => prev.filter((u) => (u._id || u.id) !== id));
    } else {
      setSelectedUsers((prev) => [...prev, userToAdd]);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError('');

    if (!groupName.trim()) {
      setError('Please enter a group name.');
      return;
    }
    if (selectedUsers.length < 2) {
      setError('Select at least 2 members to create a group.');
      return;
    }

    setCreating(true);
    try {
      const { data } = await api.post('/chats/group', {
        name: groupName.trim(),
        users: selectedUsers.map((u) => u._id || u.id),
      });

      const createdChat = data.chat || data;
      onGroupCreated(createdChat);
      setGroupName('');
      setSearchQuery('');
      setSelectedUsers([]);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group chat.');
    } finally {
      setCreating(false);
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
            {/* Header */}
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-primary flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">Create Group Chat</h3>
                  <p className="text-xs text-muted">Add 2 or more members</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="p-5 space-y-4">
              {error && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-600">
                  {error}
                </div>
              )}

              {/* Group Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Group Name
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Project Team, Study Group"
                  className="w-full bg-surface-alt border border-line rounded-xl py-2.5 px-3.5 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
              </div>

              {/* Selected Member Chips */}
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedUsers.map((u) => {
                    const uid = u._id || u.id;
                    return (
                      <motion.span
                        key={uid}
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-semibold text-primary"
                      >
                        <span>{u.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleUser(u)}
                          className="hover:text-red-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.span>
                    );
                  })}
                </div>
              )}

              {/* Search Members */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Add Members
                </label>
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users by name or email..."
                    className="w-full bg-surface-alt border border-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
              </div>

              {/* Search Results */}
              <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                {searching ? (
                  <div className="py-6 flex justify-center text-primary">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : (
                  searchResults.map((u) => {
                    const uid = u._id || u.id;
                    const isSelected = selectedUsers.some((s) => (s._id || s.id) === uid);
                    return (
                      <button
                        type="button"
                        key={uid}
                        onClick={() => toggleUser(u)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer text-left ${
                          isSelected
                            ? 'bg-sky-50/80 border-sky-200'
                            : 'hover:bg-surface-alt border-transparent'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-primary-deep text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                            {u.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">{u.name}</p>
                            <p className="text-[11px] text-muted truncate">{u.email}</p>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                disabled={creating}
                type="submit"
                className="w-full bg-gradient-to-r from-primary to-primary-deep disabled:opacity-60 text-white rounded-xl py-3 font-semibold text-sm shadow-blue flex items-center justify-center space-x-2 cursor-pointer"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Create Group</span>}
              </motion.button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}