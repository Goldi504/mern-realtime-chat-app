import { Search, Plus, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';

const DUMMY_CHATS = [
  { id: 1, name: 'Design Team', lastMessage: 'The new assets look great!', time: '10:42 AM', unread: 2, online: true },
  { id: 2, name: 'Alex Johnson', lastMessage: 'Are we still on for the meeting?', time: 'Yesterday', unread: 0, online: true },
  { id: 3, name: 'Dev Sync', lastMessage: 'Backend deployment finished.', time: 'Yesterday', unread: 0, online: false },
];

export default function Sidebar({ activeChat, setActiveChat }) {
  const { user, logout } = useAuthStore();

  return (
   <aside className="w-full md:w-80 lg:w-96 flex-shrink-0 h-full bg-surface border-r border-line flex flex-col relative z-20">      {/* Sidebar Header */}
      <div className="h-16 px-4 border-b border-line flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-primary-deep flex items-center justify-center text-white font-bold text-base shadow-sm">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-accent border-2 border-surface rounded-full"></span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink leading-tight">
              {user?.name || 'My Account'}
            </h3>
            <p className="text-xs font-medium text-accent">Online</p>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            title="New Chat"
            className="p-2 rounded-xl hover:bg-surface-alt text-muted hover:text-primary transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" />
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
            placeholder="Search conversations..."
            className="w-full bg-canvas/80 border border-transparent rounded-xl py-2.5 pl-10 pr-4 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {DUMMY_CHATS.map((chat) => {
          const isSelected = activeChat?.id === chat.id;
          return (
            <motion.button
              key={chat.id}
              whileTap={{ scale: 0.99 }}
              onClick={() => setActiveChat(chat)}
              className={`w-full flex items-center space-x-3 p-3 rounded-2xl transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'bg-sky-50 border border-sky-200/80 shadow-xs'
                  : 'hover:bg-surface-alt border border-transparent'
              }`}
            >
              <div className="relative flex-shrink-0">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-base ${
                    isSelected
                      ? 'bg-gradient-to-tr from-primary to-primary-deep text-white'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {chat.name.charAt(0)}
                </div>
                {chat.online && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-accent border-2 border-surface rounded-full"></span>
                )}
              </div>

              <div className="flex-1 min-w-0 text-left">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className={`text-sm font-semibold truncate ${isSelected ? 'text-primary' : 'text-ink'}`}>
                    {chat.name}
                  </h4>
                  <span className={`text-[11px] flex-shrink-0 ml-2 ${isSelected ? 'text-primary font-medium' : 'text-muted'}`}>
                    {chat.time}
                  </span>
                </div>
                <p className={`text-xs truncate ${chat.unread > 0 ? 'text-ink font-semibold' : 'text-muted'}`}>
                  {chat.lastMessage}
                </p>
              </div>

              {chat.unread > 0 && (
                <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-[11px] font-bold text-white shadow-xs">
                  {chat.unread}
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </aside>
  );
}