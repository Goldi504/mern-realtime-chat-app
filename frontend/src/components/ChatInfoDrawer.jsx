import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Users,
  UserPlus,
  UserMinus,
  LogOut,
  Edit3,
  Check,
  Search,
  Loader2,
  Shield,
  Mail,
  Info,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { getChatDisplayName } from '../utils/chatHelpers';
import api from '../services/api';

export default function ChatInfoDrawer({
  isOpen,
  onClose,
  chat,
  isOnline,
  onChatUpdated,
  onChatLeft,
}) {
  const { user } = useAuthStore();
  const [groupName, setGroupName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [error, setError] = useState('');

  const myId = user?._id || user?.id;
  const chatId = chat?._id || chat?.id;
  const isGroup = Boolean(chat?.isGroupChat);
  const adminId = chat?.groupAdmin?._id || chat?.groupAdmin;
  const isAdmin = isGroup && adminId === myId;
  const canAddMembers = isAdmin || !adminId;

  const otherUser = !isGroup
    ? chat?.users?.find((u) => (u._id || u.id) !== myId)
    : null;

  useEffect(() => {
    if (chat) {
      setGroupName(chat.chatName || chat.name || '');
      setSearchQuery('');
      setSearchResults([]);
      setError('');
    }
  }, [chat, isOpen]);

  // Search users to add to group
  useEffect(() => {
    if (!isOpen || !isGroup || !canAddMembers || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get(`/users?search=${encodeURIComponent(searchQuery)}`);
        const list = Array.isArray(data) ? data : data.users || [];
        const existingIds = new Set((chat?.users || []).map((u) => u._id || u.id));
        setSearchResults(list.filter((u) => !existingIds.has(u._id || u.id)));
      } catch (err) {
        console.error('Member search error:', err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, isOpen, isGroup, canAddMembers, chat]);

  const handleRenameGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim() || groupName.trim() === (chat.chatName || chat.name)) return;

    setRenaming(true);
    setError('');
    try {
      const { data } = await api.put('/chats/rename', {
        chatId,
        chatName: groupName.trim(),
      });
      onChatUpdated?.(data.chat || data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not rename group.');
    } finally {
      setRenaming(false);
    }
  };

  const handleAddMember = async (userId) => {
    setActionLoadingId(userId);
    setError('');
    try {
      const { data } = await api.put('/chats/groupadd', { chatId, userId });
      onChatUpdated?.(data.chat || data);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemoveOrLeave = async (targetUserId) => {
    setActionLoadingId(targetUserId);
    setError('');
    try {
      const { data } = await api.put('/chats/groupremove', {
        chatId,
        userId: targetUserId,
      });

      if (targetUserId === myId) {
        onChatLeft?.(chatId);
        onClose();
      } else {
        onChatUpdated?.(data.chat || data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update group members.');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!chat) return null;

  const displayName = getChatDisplayName(chat, user);
  const contactAvatar = otherUser?.profilePic || otherUser?.avatar || otherUser?.pic;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
          />

          {/* Right Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-sm bg-surface h-full border-l border-line shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="h-16 px-5 border-b border-line flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">
                {isGroup ? 'Group Info' : 'Contact Info'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-600">
                  {error}
                </div>
              )}

              {/* Avatar & Primary Title */}
              <div className="flex flex-col items-center text-center pt-2">
                {!isGroup && contactAvatar ? (
                  <img
                    src={contactAvatar}
                    alt={displayName}
                    className="w-24 h-24 rounded-full object-cover border-4 border-sky-50 shadow-soft"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary to-primary-deep text-white text-3xl font-bold flex items-center justify-center shadow-blue">
                    {isGroup ? <Users className="w-10 h-10" /> : displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <h4 className="text-lg font-bold text-ink mt-3">{displayName}</h4>
                <span
                  className={`inline-flex items-center space-x-1.5 text-xs font-semibold mt-1 ${
                    isGroup || isOnline ? 'text-accent' : 'text-muted'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isGroup || isOnline ? 'bg-accent' : 'bg-slate-300'
                    }`}
                  />
                  <span>
                    {isGroup
                      ? `${chat.users?.length || 0} members`
                      : isOnline
                      ? 'Online now'
                      : 'Offline'}
                  </span>
                </span>
              </div>

              {/* 1-on-1 Contact Details */}
              {!isGroup && otherUser && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-surface-alt border border-line space-y-1">
                    <div className="flex items-center space-x-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                      <Info className="w-3.5 h-3.5 text-primary" />
                      <span>About</span>
                    </div>
                    <p className="text-sm text-ink">
                      {otherUser.about || 'Hey there! I am using Chat App.'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-surface-alt border border-line space-y-1">
                    <div className="flex items-center space-x-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                      <Mail className="w-3.5 h-3.5 text-primary" />
                      <span>Email</span>
                    </div>
                    <p className="text-sm text-ink">{otherUser.email}</p>
                  </div>
                </div>
              )}

              {/* Group Management Controls */}
              {isGroup && (
                <>
                  {/* Rename Group */}
                  <form onSubmit={handleRenameGroup} className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Group Name
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="relative flex-1">
                        <Edit3 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input
                          type="text"
                          value={groupName}
                          onChange={(e) => setGroupName(e.target.value)}
                          className="w-full bg-surface-alt border border-line rounded-xl py-2 pl-9 pr-3 text-sm text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={renaming}
                        className="p-2.5 rounded-xl bg-primary text-white hover:brightness-105 disabled:opacity-60 cursor-pointer"
                        title="Save group name"
                      >
                        {renaming ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </form>

                  {/* Add Member Search (Admin Only) */}
                  {canAddMembers && (
                    <div className="space-y-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Add Member
                      </label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by name or email..."
                          className="w-full bg-surface-alt border border-line rounded-xl py-2 pl-9 pr-3 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                        />
                      </div>

                      {searching && (
                        <div className="py-2 flex justify-center text-primary">
                          <Loader2 className="w-4 h-4 animate-spin" />
                        </div>
                      )}

                      {searchResults.length > 0 && (
                        <div className="space-y-1 max-h-36 overflow-y-auto border border-line rounded-xl p-1.5 bg-canvas/50">
                          {searchResults.map((u) => {
                            const uid = u._id || u.id;
                            return (
                              <div
                                key={uid}
                                className="flex items-center justify-between p-2 rounded-lg hover:bg-surface"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-ink truncate">{u.name}</p>
                                  <p className="text-[11px] text-muted truncate">{u.email}</p>
                                </div>
                                <button
                                  type="button"
                                  disabled={actionLoadingId === uid}
                                  onClick={() => handleAddMember(uid)}
                                  className="p-1.5 rounded-lg bg-sky-50 text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                                >
                                  {actionLoadingId === uid ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <UserPlus className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Current Members List */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Members ({chat.users?.length || 0})
                    </label>
                    <div className="space-y-1.5">
                      {(chat.users || []).map((member) => {
                        const memberId = member._id || member.id;
                        const memberIsAdmin = memberId === adminId;
                        const memberAvatar = member.profilePic || member.avatar || member.pic;

                        return (
                          <div
                            key={memberId}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-surface-alt/70 border border-line/60"
                          >
                            <div className="flex items-center space-x-2.5 min-w-0">
                              {memberAvatar ? (
                                <img
                                  src={memberAvatar}
                                  alt={member.name}
                                  className="w-8 h-8 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-primary-deep text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                                  {member.name?.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-ink truncate">
                                  {member.name} {memberId === myId && '(You)'}
                                </p>
                                {memberIsAdmin && (
                                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-primary">
                                    <Shield className="w-3 h-3" />
                                    <span>Admin</span>
                                  </span>
                                )}
                              </div>
                            </div>

                            {isAdmin && memberId !== myId && (
                              <button
                                type="button"
                                disabled={actionLoadingId === memberId}
                                onClick={() => handleRemoveOrLeave(memberId)}
                                title="Remove member"
                                className="p-1.5 rounded-lg text-muted hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                {actionLoadingId === memberId ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <UserMinus className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer Leave Group Action */}
            {isGroup && (
              <div className="p-4 border-t border-line">
                <button
                  type="button"
                  disabled={actionLoadingId === myId}
                  onClick={() => handleRemoveOrLeave(myId)}
                  className="w-full py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-sm flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                >
                  {actionLoadingId === myId ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <LogOut className="w-4 h-4" />
                      <span>Leave Group</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}