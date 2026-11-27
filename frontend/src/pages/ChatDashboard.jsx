import { useState } from 'react';
import Sidebar from '../layout/Sidebar';
import ChatWindow from '../components/ChatWindow';
import { MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ChatDashboard() {
  const [activeChat, setActiveChat] = useState(null);

  return (
    <div className="h-screen w-full flex bg-canvas overflow-hidden">
      {/* Sidebar */}
      <div className={`${activeChat ? 'hidden md:flex' : 'flex'} w-full md:w-80 lg:w-96 flex-shrink-0 h-full z-20`}>
        <Sidebar activeChat={activeChat} setActiveChat={setActiveChat} />
      </div>

      {/* Main Chat Area */}
      <main className={`${!activeChat ? 'hidden md:flex' : 'flex'} flex-1 min-w-0 flex-col relative z-10`}>
        {activeChat ? (
          <ChatWindow activeChat={activeChat} onBack={() => setActiveChat(null)} />
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4 chat-wallpaper"
          >
            <div className="w-20 h-20 bg-surface rounded-3xl flex items-center justify-center border border-line shadow-soft">
              <MessageSquare className="w-9 h-9 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-ink tracking-tight">Select a conversation</h2>
            <p className="text-muted max-w-sm text-sm">
              Pick a contact from the sidebar or start a new chat to begin messaging in real time.
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}