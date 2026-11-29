import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  ArrowLeft,
  MoreVertical,
  Image as ImageIcon,
  CheckCheck,
  X,
  Loader2,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { getChatDisplayName } from '../utils/chatHelpers';
import { socket } from '../services/socket';
import api from '../services/api';
import ChatInfoDrawer from './ChatInfoDrawer';

export default function ChatWindow({
  activeChat,
  onBack,
  onMessageSent,
  onChatUpdated,
  onChatLeft,
  onlineUsers = [],
}) {
  const { user } = useAuthStore();
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Typing states
  const [isTyping, setIsTyping] = useState(false);
  const [selfTyping, setSelfTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  // ImageKit media staging states
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const chatId = activeChat?._id || activeChat?.id;
  const myId = user?._id || user?.id;
  const isGroup = Boolean(activeChat?.isGroupChat);
  const chatTitle = getChatDisplayName(activeChat, user);

  const otherUser = !isGroup
    ? activeChat?.users?.find((u) => (u._id || u.id) !== myId)
    : null;
  const otherUserId = otherUser?._id || otherUser?.id;
  const contactAvatar = otherUser?.profilePic || otherUser?.avatar || otherUser?.pic;
  const isOtherOnline =
    onlineUsers.length === 0 || (otherUserId && onlineUsers.includes(otherUserId));

  // Auto-scroll on new messages or typing indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // 1. Fetch message history & join Socket.io room
  useEffect(() => {
    if (!chatId) return;

    const loadMessages = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/messages/${chatId}`);
        setMessages(Array.isArray(data) ? data : data.messages || []);
        socket.emit('join chat', chatId);
      } catch (err) {
        console.error('Failed to load messages:', err);
      } finally {
        setLoading(false);
      }
    };

    loadMessages();
    setIsTyping(false);
    clearAttachment();
  }, [chatId]);

  // 2. Listen for incoming messages & typing events
  useEffect(() => {
    const handleMessageReceived = (incoming) => {
      const incomingChatId = incoming.chat?._id || incoming.chat;
      if (incomingChatId === chatId) {
        setMessages((prev) => {
          const exists = prev.some((m) => (m._id || m.id) === (incoming._id || incoming.id));
          return exists ? prev : [...prev, incoming];
        });
      }
    };

    const handleTyping = (room) => {
      if (!room || room === chatId) setIsTyping(true);
    };

    const handleStopTyping = (room) => {
      if (!room || room === chatId) setIsTyping(false);
    };

    socket.on('message received', handleMessageReceived);
    socket.on('typing', handleTyping);
    socket.on('stop typing', handleStopTyping);

    return () => {
      socket.off('message received', handleMessageReceived);
      socket.off('typing', handleTyping);
      socket.off('stop typing', handleStopTyping);
    };
  }, [chatId]);

  // 3. Handle typing input with debounce
  const handleInputChange = (e) => {
    setNewMessage(e.target.value);

    if (!selfTyping) {
      setSelfTyping(true);
      socket.emit('typing', chatId);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop typing', chatId);
      setSelfTyping(false);
    }, 2000);
  };

  // 4. Image attachment handlers
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearAttachment = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // 5. Send text and/or ImageKit media message
  const handleSend = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || sending) return;

    socket.emit('stop typing', chatId);
    setSelfTyping(false);
    setSending(true);

    try {
      let uploadedImageUrl = '';

      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const uploadRes = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploadedImageUrl = uploadRes.data?.url || uploadRes.data?.imageUrl || '';
      }

      const payload = {
        chatId,
        content: newMessage.trim(),
        ...(uploadedImageUrl && { image: uploadedImageUrl, mediaUrl: uploadedImageUrl }),
      };

      const { data } = await api.post('/messages', payload);
      const savedMsg = data.message || data;

      setMessages((prev) => [...prev, savedMsg]);
      socket.emit('new message', savedMsg);
      onMessageSent?.(savedMsg);

      setNewMessage('');
      clearAttachment();
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const statusSubtitle = isTyping
    ? 'Typing...'
    : isGroup
    ? `${activeChat?.users?.length || 0} members`
    : isOtherOnline
    ? 'Online'
    : 'Offline';

  return (
    <div className="flex-1 flex flex-col h-full chat-wallpaper">
      {/* Top Header */}
      <header className="h-16 px-4 md:px-6 border-b border-line bg-surface/95 backdrop-blur-md flex items-center justify-between z-20">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="md:hidden p-2 -ml-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setIsInfoOpen(true)}
            className="flex items-center space-x-3 text-left group cursor-pointer"
          >
            <div className="relative">
              {!isGroup && contactAvatar ? (
                <img
                  src={contactAvatar}
                  alt={chatTitle}
                  className="w-10 h-10 rounded-full object-cover border border-line"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-primary-deep flex items-center justify-center font-bold text-white shadow-xs">
                  {isGroup ? <Users className="w-5 h-5" /> : chatTitle.charAt(0).toUpperCase()}
                </div>
              )}

              {(isGroup || isOtherOnline) && (
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-accent border-2 border-surface rounded-full"></span>
              )}
            </div>

            <div>
              <h3 className="text-sm md:text-base font-bold text-ink group-hover:text-primary transition-colors leading-tight">
                {chatTitle}
              </h3>
              <p
                className={`text-xs font-medium ${
                  isTyping || isGroup || isOtherOnline ? 'text-accent' : 'text-muted'
                }`}
              >
                {statusSubtitle}
              </p>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsInfoOpen(true)}
          title={isGroup ? 'Group Info' : 'Contact Info'}
          className="p-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3.5">
        {loading ? (
          <div className="h-full flex items-center justify-center text-primary">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <span className="px-4 py-2 rounded-full bg-surface/90 border border-line text-xs text-muted shadow-xs">
              Say hello to start the conversation!
            </span>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const senderId = msg.sender?._id || msg.sender?.id || msg.sender;
              const isMe = senderId === myId;
              const text = msg.content || msg.text;
              const imgUrl = msg.image || msg.mediaUrl || msg.fileUrl;
              const timeStr = msg.createdAt
                ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '';

              return (
                <motion.div
                  key={msg._id || msg.id}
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
                    {/* Sender name in group chats */}
                    {!isMe && isGroup && msg.sender?.name && (
                      <p className="text-[11px] font-bold text-primary mb-1">
                        {msg.sender.name}
                      </p>
                    )}

                    {/* ImageKit Attachment */}
                    {imgUrl && (
                      <img
                        src={imgUrl}
                        alt="Shared attachment"
                        className="rounded-xl max-h-60 w-auto object-cover mb-2 border border-black/5"
                      />
                    )}

                    {text && <p className="text-sm leading-relaxed break-words">{text}</p>}

                    <div
                      className={`flex items-center justify-end space-x-1 mt-1 text-[10px] ${
                        isMe ? 'text-sky-100' : 'text-muted'
                      }`}
                    >
                      <span>{timeStr}</span>
                      {isMe && <CheckCheck className="w-3.5 h-3.5 text-sky-200" />}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {/* Animated Typing Indicator Bubble */}
        <AnimatePresence>
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex justify-start"
            >
              <div className="bg-surface border border-line px-4 py-3 rounded-2xl rounded-bl-xs shadow-soft flex items-center space-x-1.5">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 0.6, delay: dot * 0.15 }}
                    className="w-2 h-2 rounded-full bg-primary/70"
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Image Staging Preview Bar */}
      <AnimatePresence>
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="px-4 py-3 bg-surface/95 border-t border-line flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <img
                src={previewUrl}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover border border-line shadow-xs"
              />
              <div>
                <p className="text-xs font-semibold text-ink truncate max-w-[200px]">
                  {selectedFile?.name}
                </p>
                <p className="text-[11px] text-muted">Ready to send via ImageKit</p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearAttachment}
              className="p-1.5 rounded-lg bg-surface-alt hover:bg-red-50 text-muted hover:text-red-500 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Input Bar */}
      <div className="p-3 md:p-4 bg-surface border-t border-line">
        <form onSubmit={handleSend} className="flex items-center space-x-2 md:space-x-3 max-w-4xl mx-auto">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach image"
            className="p-2.5 rounded-xl bg-surface-alt hover:bg-sky-50 border border-line text-muted hover:text-primary transition-colors cursor-pointer"
          >
            <ImageIcon className="w-5 h-5" />
          </motion.button>

          <div className="flex-1">
            <input
              type="text"
              value={newMessage}
              onChange={handleInputChange}
              placeholder="Type a message..."
              className="w-full bg-surface-alt border border-line rounded-xl py-2.5 px-4 text-sm text-ink placeholder-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={sending || (!newMessage.trim() && !selectedFile)}
            type="submit"
            className="p-3 rounded-xl bg-gradient-to-r from-primary to-primary-deep disabled:opacity-50 text-white shadow-blue flex items-center justify-center cursor-pointer"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </motion.button>
        </form>
      </div>

      {/* Contact & Group Info Drawer */}
      <ChatInfoDrawer
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
        chat={activeChat}
        isOnline={isOtherOnline}
        onChatUpdated={onChatUpdated}
        onChatLeft={onChatLeft}
      />
    </div>
  );
}