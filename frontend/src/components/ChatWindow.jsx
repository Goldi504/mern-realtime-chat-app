import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Smile, ArrowLeft, MoreVertical, Image as ImageIcon, CheckCheck } from 'lucide-react';

const INITIAL_MESSAGES = [
  { id: 1, text: 'Hey! Welcome to the redesigned chat interface.', sender: 'other', time: '10:40 AM' },
  { id: 2, text: 'This light Ocean Blue & Slate palette is so much cleaner and easier to read!', sender: 'me', time: '10:41 AM' },
  { id: 3, text: 'Ready to connect the real Socket.io backend next?', sender: 'other', time: '10:42 AM' },
];

export default function ChatWindow({ activeChat, onBack }) {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: newMessage,
        sender: 'me',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setNewMessage('');
  };

  return (
    <div className="flex-1 flex flex-col h-full chat-wallpaper">
      {/* Top Header */}
      <header className="h-16 px-4 md:px-6 border-b border-line bg-surface/95 backdrop-blur-md flex items-center justify-between z-20">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="md:hidden p-2 -ml-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-primary-deep flex items-center justify-center font-bold text-white shadow-xs">
              {activeChat.name.charAt(0)}
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-accent border-2 border-surface rounded-full"></span>
          </div>

          <div>
            <h3 className="text-sm md:text-base font-bold text-ink leading-tight">
              {activeChat.name}
            </h3>
            <p className="text-xs font-medium text-accent">Active now</p>
          </div>
        </div>

        <button className="p-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer">
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3.5">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isMe = msg.sender === 'me';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] md:max-w-md px-4 py-2.5 rounded-2xl ${
                    isMe
                      ? 'bg-gradient-to-r from-primary to-primary-deep text-white rounded-br-xs shadow-blue'
                      : 'bg-surface border border-line text-ink rounded-bl-xs shadow-soft'
                  }`}
                >
                  <p className="text-sm leading-relaxed break-words">{msg.text}</p>
                  <div
                    className={`flex items-center justify-end space-x-1 mt-1 text-[10px] ${
                      isMe ? 'text-sky-100' : 'text-muted'
                    }`}
                  >
                    <span>{msg.time}</span>
                    {isMe && <CheckCheck className="w-3.5 h-3.5 text-sky-200" />}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Bar */}
      <div className="p-3 md:p-4 bg-surface border-t border-line">
        <form onSubmit={handleSend} className="flex items-center space-x-2 md:space-x-3 max-w-4xl mx-auto">
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            type="button"
            title="Attach image"
            className="p-2.5 rounded-xl bg-surface-alt hover:bg-sky-50 border border-line text-muted hover:text-primary transition-colors cursor-pointer"
          >
            <ImageIcon className="w-5 h-5" />
          </motion.button>

          <div className="flex-1 relative">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="w-full bg-surface-alt border border-line rounded-xl py-2.5 pl-4 pr-10 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary transition-colors cursor-pointer"
            >
              <Smile className="w-5 h-5" />
            </button>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            className="p-3 rounded-xl bg-gradient-to-r from-primary to-primary-deep text-white shadow-blue flex items-center justify-center cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </form>
      </div>
    </div>
  );
}