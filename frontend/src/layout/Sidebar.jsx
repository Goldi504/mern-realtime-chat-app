import { useState, useEffect, useRef } from 'react';
import { Search, Plus, Users, LogOut, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';
import { getChatDisplayName } from '../utils/chatHelpers';
import NewChatModal from '../components/NewChatModal';
import GroupChatModal from '../components/GroupChatModal';
import ProfileDrawer from '../components/ProfileDrawer';
import api from '../services/api';

export default function Sidebar({
  activeChat,
  setActiveChat,
  latestIncoming,
  updatedChat,
  removedChatId,
  onlineUsers = [],
}) {
  const { user, logout } = useAuthStore();
  const [chats, setChats] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const profile = user?.user || user;
  const myId = profile?._id || profile?.id;
  const activeChatIdRef = useRef(null);

  useEffect(() => {
    activeChatIdRef.current = activeChat?._id || activeChat?.id || null;
  }, [activeChat]);

  useEffect(() => {
    const fetchChats = async () => {
      try {
        const { data } = await api.get('/chats');
        setChats(Array.isArray(data) ? data : data.chats || []);
      } catch (err) {
        console.error('Error loading chats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchChats();
  }, []);

  // Move latest conversation to top & increment unread badge if chat is inactive
  useEffect(() => {
    if (!latestIncoming) return;
    const incomingChatId = latestIncoming.chat?._id || latestIncoming.chat;
    const senderId = latestIncoming.sender?._id || latestIncoming.sender?.id || latestIncoming.sender;

    setChats((prev) => {
      const target = prev.find((c) => (c._id || c.id) === incomingChatId);
      if (!target) return prev;
      const updated = { ...target, latestMessage: latestIncoming };
      const others = prev.filter((c) => (c._id || c.id) !== incomingChatId);
      return [updated, ...others];
    });

    if (incomingChatId && incomingChatId !== activeChatIdRef.current && senderId !== myId) {
      setUnreadCounts((prev) => ({
        ...prev,
        [incomingChatId]: (prev[incomingChatId] || 0) + 1,
      }));
    }
  }, [latestIncoming, myId]);

  // Sync group renames or member updates
  useEffect(() => {
    if (!updatedChat) return;
    const updatedId = updatedChat._id || updatedChat.id;
    setChats((prev) =>
      prev.map((c) => ((c._id || c.id) === updatedId ? updatedChat : c))
    );
  }, [updatedChat]);

  // Remove chat if user leaves a group
  useEffect(() => {
    if (!removedChatId) return;
    setChats((prev) => prev.filter((c) => (c._id || c.id) !== removedChatId));
  }, [removedChatId]);

  const handleSelectChat = (chat) => {
    const chatId = chat._id || chat.id;
    setUnreadCounts((prev) => {
      if (!prev[chatId]) return prev;
      const next = { ...prev };
      delete next[chatId];
      return next;
    });
    setActiveChat(chat);
  };

  const handleChatCreated = (newChat) => {
    const newId = newChat._id || newChat.id;
    setChats((prev) => {
      const exists = prev.some((c) => (c._id || c.id) === newId);
      return exists ? prev : [newChat, ...prev];
    });
    handleSelectChat(newChat);
  };

  const filteredChats = chats.filter((chat) =>
    getChatDisplayName(chat, profile).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const myAvatar = profile?.profilePic || profile?.avatar || profile?.pic;
  const myName = profile?.name || 'My Account';

  return (
    <>
      <aside className="w-full md:w-80 lg:w-96 flex-shrink-0 h-full bg-surface border-r border-line flex flex-col relative z-20">
        {/* Sidebar Header */}
        <div className="h-16 px-4 border-b border-line flex items-center justify-between">
          <button
            onClick={() => setIsProfileOpen(true)}
            title="Edit Profile"
            className="flex items-center space-x-3 text-left group cursor-pointer"
          >
            <div className="relative">
              {myAvatar ? (
                <img
                  src={myAvatar}
                  alt={myName}
                  className="w-10 h-10 rounded-full object-cover border border-line"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-primary-deep flex items-center justify-center text-white font-bold text-base shadow-xs">
                  {myName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-accent border-2 border-surface rounded-full"></span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink group-hover:text-primary transition-colors leading-tight">
                {myName}
              </h3>
              <p className="text-xs font-medium text-accent">Online</p>
            </div>
          </button>

          <div className="flex items-center space-x-1">
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsNewChatOpen(true)}
              title="New Direct Chat"
              className="p-2 rounded-xl hover:bg-sky-50 text-muted hover:text-primary transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsGroupOpen(true)}
              title="New Group Chat"
              className="p-2 rounded-xl hover:bg-sky-50 text-muted hover:text-primary transition-colors cursor-pointer"
            >
              <Users className="w-5 h-5" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={logout}
              title="Logout"
              className="p-2 rounded-xl hover:bg-red-50 text-muted hover:text-red-500 transition-colors cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </motion.button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-3.5 border-b border-line/60">
          <div className="relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search conversations..."
              className="w-full bg-canvas/80 border border-transparent rounded-xl py-2.5 pl-10 pr-4 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {loading ? (
            <div className="py-12 flex justify-center text-primary">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <p className="text-sm font-medium text-ink">No conversations yet</p>
              <p className="text-xs text-muted">
                Click <span className="font-bold text-primary">+</span> for a direct chat or{' '}
                <span className="font-bold text-primary">Groups</span> to create a room.
              </p>
            </div>
          ) : (
            filteredChats.map((chat) => {
              const chatId = chat._id || chat.id;
              const activeId = activeChat?._id || activeChat?.id;
              const isSelected = activeId === chatId;
              const unread = unreadCounts[chatId] || 0;
              const displayName = getChatDisplayName(chat, profile);

              const members = chat.participants || chat.users || [];
              const otherUser = !chat.isGroupChat
                ? members.find((u) => (u._id || u.id) !== myId)
                : null;
              const otherUserId = otherUser?._id || otherUser?.id;
              const contactAvatar = otherUser?.profilePic || otherUser?.avatar || otherUser?.pic;
              const isOnline =
                chat.isGroupChat ||
                Boolean(otherUser?.isOnline) ||
                Boolean(otherUserId && onlineUsers.includes(otherUserId));

              const lastMsgText =
                chat.latestMessage?.content ||
                (chat.latestMessage?.image || chat.latestMessage?.mediaUrl ? '📷 Photo' : null) ||
                chat.lastMessage ||
                'Start a conversation';

              return (
                <motion.button
                  key={chatId}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => handleSelectChat(chat)}
                  className={`w-full flex items-center space-x-3 p-3 rounded-2xl transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 border border-sky-200/80 shadow-xs'
                      : 'hover:bg-surface-alt border border-transparent'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    {!chat.isGroupChat && contactAvatar ? (
                      <img
                        src={contactAvatar}
                        alt={displayName}
                        className="w-12 h-12 rounded-full object-cover border border-line"
                      />
                    ) : (
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-base ${
                          isSelected
                            ? 'bg-gradient-to-tr from-primary to-primary-deep text-white'
                            : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {chat.isGroupChat ? (
                          <Users className="w-5 h-5" />
                        ) : (
                          displayName.charAt(0).toUpperCase()
                        )}
                      </div>
                    )}

                    {isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-accent border-2 border-surface rounded-full"></span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4
                        className={`text-sm truncate ${
                          isSelected
                            ? 'font-bold text-primary'
                            : unread > 0
                            ? 'font-bold text-ink'
                            : 'font-semibold text-ink'
                        }`}
                      >
                        {displayName}
                      </h4>

                      {unread > 0 && (
                        <span className="ml-2 px-2 py-0.5 text-[11px] font-bold rounded-full bg-primary text-white shadow-xs">
                          {unread}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs truncate ${
                        unread > 0 ? 'font-semibold text-ink' : 'text-muted'
                      }`}
                    >
                      {lastMsgText}
                    </p>
                  </div>
                </motion.button>
              );
            })
          )}
        </div>
      </aside>

      <NewChatModal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        onSelectChat={handleChatCreated}
      />

      <GroupChatModal
        isOpen={isGroupOpen}
        onClose={() => setIsGroupOpen(false)}
        onGroupCreated={handleChatCreated}
      />

      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </>
  );
}