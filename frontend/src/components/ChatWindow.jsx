import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  ArrowLeft,
  MoreVertical,
  Image as ImageIcon,
  Check,
  CheckCheck,
  X,
  Loader2,
  Users,
  Smile,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { getChatDisplayName } from "../utils/chatHelpers";
import { socket } from "../services/socket";
import api from "../services/api";
import ChatInfoDrawer from "./ChatInfoDrawer";

const QUICK_EMOJIS = [
  "😀",
  "😂",
  "🥹",
  "😍",
  "🔥",
  "👍",
  "🙏",
  "🎉",
  "❤️",
  "💯",
  "🤔",
  "😎",
  "👏",
  "🚀",
  "✨",
  "🥳",
];

function formatDateSeparator(dateValue) {
  const date = new Date(dateValue);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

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
  const [lightboxImage, setLightboxImage] = useState(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Typing states
  const [typingUser, setTypingUser] = useState(null);
  const [selfTyping, setSelfTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  // ImageKit media staging states
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const chatId = activeChat?._id || activeChat?.id;
  const myId = user?._id || user?.id;
  const isGroup = Boolean(activeChat?.isGroupChat);
  const membersList = activeChat?.participants || activeChat?.users || [];
  const otherUser = !isGroup
    ? membersList.find((u) => (u._id || u.id) !== myId)
    : null;
  const chatTitle = isGroup
    ? activeChat?.chatName || activeChat?.name || "Group Chat"
    : otherUser?.name || getChatDisplayName(activeChat, user);
  const otherUserId = otherUser?._id || otherUser?.id;
  const contactAvatar =
    otherUser?.profilePic || otherUser?.avatar || otherUser?.pic;
  const isOtherOnline = Boolean(
    otherUser?.isOnline || (otherUserId && onlineUsers.includes(otherUserId)),
  );

  // Auto-scroll on new messages or typing indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  // 1. Fetch message history & join Socket.io room
  useEffect(() => {
    if (!chatId) return;

    const loadMessages = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/messages/${chatId}`);
        const loaded = Array.isArray(data) ? data : data.messages || [];
        setMessages(loaded);
        socket.emit("joinChat", { chatId });
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        setLoading(false);
      }
    };

    loadMessages();
    setTypingUser(null);
    setShowEmojis(false);
    clearAttachment();

    return () => {
      socket.emit("leaveChat", chatId);
    };
  }, [chatId]);

  // 2. Listen for incoming messages, delivery receipts & typing events
  useEffect(() => {
    const handleMessageReceived = (incoming) => {
      const incomingChatId = incoming.chat?._id || incoming.chat;
      const incomingMsgId = incoming._id || incoming.id;
      const senderId =
        incoming.sender?._id || incoming.sender?.id || incoming.sender;

      if (incomingChatId === chatId) {
        setMessages((prev) => {
          const exists = prev.some((m) => (m._id || m.id) === incomingMsgId);
          return exists ? prev : [...prev, incoming];
        });

        if (senderId && senderId !== myId && incomingMsgId) {
          socket.emit("messageDelivered", incomingMsgId);
        }
      }
    };

    const handleMessageDelivered = ({ messageId, userId: recipientId }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if ((m._id || m.id) !== messageId) return m;
          const existing = Array.isArray(m.deliveredTo) ? m.deliveredTo : [];
          if (existing.includes(recipientId)) return m;
          return { ...m, deliveredTo: [...existing, recipientId] };
        }),
      );
    };

    const handleUserTyping = (payload) => {
      if (payload?.chatId === chatId && payload?.userId !== myId) {
        setTypingUser(payload.name || "Typing...");
      }
    };

    const handleUserStoppedTyping = (payload) => {
      if (payload?.chatId === chatId) {
        setTypingUser(null);
      }
    };

    socket.on("newMessage", handleMessageReceived);
    socket.on("message received", handleMessageReceived);
    socket.on("messageDelivered", handleMessageDelivered);
    socket.on("userTyping", handleUserTyping);
    socket.on("userStoppedTyping", handleUserStoppedTyping);

    return () => {
      socket.off("newMessage", handleMessageReceived);
      socket.off("message received", handleMessageReceived);
      socket.off("messageDelivered", handleMessageDelivered);
      socket.off("userTyping", handleUserTyping);
      socket.off("userStoppedTyping", handleUserStoppedTyping);
    };
  }, [chatId, myId]);

  // 3. Handle typing input with debounce
  const handleInputChange = (e) => {
    setNewMessage(e.target.value);

    if (!selfTyping) {
      setSelfTyping(true);
      socket.emit("typing", { chatId });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stopTyping", { chatId });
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
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 5. Send text and/or ImageKit media message
  const handleSend = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || sending) return;

    socket.emit("stopTyping", { chatId });
    setSelfTyping(false);
    setShowEmojis(false);
    setSending(true);

    try {
      const trimmedText = newMessage.trim();
      let uploadedImageUrl = "";

      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("chatId", chatId);
        if (trimmedText) {
          formData.append("content", trimmedText);
          formData.append("text", trimmedText);
        }

        const uploadRes = await api.post("/messages/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        const createdMessage = uploadRes.data?.message?._id
          ? uploadRes.data.message
          : uploadRes.data?._id
            ? uploadRes.data
            : null;

        if (createdMessage) {
          setMessages((prev) => {
            const savedId = createdMessage._id || createdMessage.id;
            const exists = prev.some((m) => (m._id || m.id) === savedId);
            return exists ? prev : [...prev, createdMessage];
          });
          onMessageSent?.(createdMessage);
          setNewMessage("");
          clearAttachment();
          return;
        }
        uploadedImageUrl =
          uploadRes.data?.url ||
          uploadRes.data?.imageUrl ||
          uploadRes.data?.data?.url ||
          "";
      }

      const payload = {
        chatId,
        chat: chatId,
        content: trimmedText,
        text: trimmedText,
        ...(uploadedImageUrl && {
          image: uploadedImageUrl,
          mediaUrl: uploadedImageUrl,
          fileUrl: uploadedImageUrl,
        }),
      };

      const { data } = await api.post("/messages", payload);
      const savedMsg = data.message || data;

      setMessages((prev) => {
        const savedId = savedMsg._id || savedMsg.id;
        const exists = prev.some((m) => (m._id || m.id) === savedId);
        return exists ? prev : [...prev, savedMsg];
      });
      onMessageSent?.(savedMsg);

      setNewMessage("");
      clearAttachment();
    } catch (err) {
      console.error(
        "Error sending message:",
        err.response?.data || err.message,
      );
    } finally {
      setSending(false);
    }
  };

  const statusSubtitle = typingUser
    ? isGroup
      ? `${typingUser} is typing...`
      : "Typing..."
    : isGroup
      ? `${membersList.length} members`
      : isOtherOnline
        ? "Online"
        : "Offline";

  return (
    <div className="flex-1 flex flex-col h-full chat-wallpaper relative">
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
                  {isGroup ? (
                    <Users className="w-5 h-5" />
                  ) : (
                    chatTitle.charAt(0).toUpperCase()
                  )}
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
                  typingUser || isGroup || isOtherOnline
                    ? "text-accent"
                    : "text-muted"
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
          title={isGroup ? "Group Info" : "Contact Info"}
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
            {messages.map((msg, index) => {
              const senderId = msg.sender?._id || msg.sender?.id || msg.sender;
              const isMe = senderId === myId;
              const text = msg.content || msg.text;
              const imgUrl = msg.image || msg.mediaUrl || msg.fileUrl;
              const timeStr = msg.createdAt
                ? new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";

              const prevMsg = messages[index - 1];
              const showDatePill =
                msg.createdAt &&
                (!prevMsg?.createdAt ||
                  new Date(prevMsg.createdAt).toDateString() !==
                    new Date(msg.createdAt).toDateString());

              const isDelivered =
                Array.isArray(msg.deliveredTo) && msg.deliveredTo.length > 0;

              return (
                <div key={msg._id || msg.id || index}>
                  {showDatePill && (
                    <div className="my-3 flex justify-center">
                      <span className="px-3 py-1 rounded-full bg-surface/90 border border-line text-[11px] font-medium text-muted shadow-2xs">
                        {formatDateSeparator(msg.createdAt)}
                      </span>
                    </div>
                  )}

                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 26 }}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] md:max-w-md px-4 py-2.5 rounded-2xl ${
                        isMe
                          ? "bg-gradient-to-r from-primary to-primary-deep text-white rounded-br-xs shadow-blue"
                          : "bg-surface border border-line text-ink rounded-bl-xs shadow-soft"
                      }`}
                    >
                      {/* Sender name in group chats */}
                      {!isMe && isGroup && msg.sender?.name && (
                        <p className="text-[11px] font-bold text-primary mb-1">
                          {msg.sender.name}
                        </p>
                      )}

                      {/* ImageKit Attachment with Lightbox Trigger */}
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt="Shared attachment"
                          onClick={() => setLightboxImage(imgUrl)}
                          className="rounded-xl max-h-60 w-auto object-cover mb-2 border border-black/5 cursor-pointer hover:opacity-95 transition-opacity"
                        />
                      )}

                      {text && (
                        <p className="text-sm leading-relaxed break-words">
                          {text}
                        </p>
                      )}

                      <div
                        className={`flex items-center justify-end space-x-1 mt-1 text-[10px] ${
                          isMe ? "text-sky-100" : "text-muted"
                        }`}
                      >
                        <span>{timeStr}</span>
                        {isMe &&
                          (isDelivered ? (
                            <CheckCheck className="w-3.5 h-3.5 text-sky-200" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-sky-200/80" />
                          ))}
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </AnimatePresence>
        )}

        {/* Animated Typing Indicator Bubble */}
        <AnimatePresence>
          {typingUser && (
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
                    transition={{
                      repeat: Infinity,
                      duration: 0.6,
                      delay: dot * 0.15,
                    }}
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
                <p className="text-[11px] text-muted">
                  Ready to send via ImageKit
                </p>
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

      {/* Quick Emoji Popover */}
      <AnimatePresence>
        {showEmojis && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="absolute bottom-20 left-4 z-30 w-64 rounded-2xl bg-surface border border-line p-2.5 shadow-soft"
          >
            <div className="flex items-center justify-between px-1 mb-1.5">
              <span className="text-[11px] font-semibold text-muted">
                Quick Emojis
              </span>
              <button
                type="button"
                onClick={() => setShowEmojis(false)}
                className="text-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setNewMessage((prev) => prev + emoji)}
                  className="p-1 rounded-lg hover:bg-surface-alt text-base transition-colors cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Input Bar */}
      <div className="p-3 md:p-4 bg-surface border-t border-line">
        <form
          onSubmit={handleSend}
          className="flex items-center space-x-2 md:space-x-3 max-w-4xl mx-auto"
        >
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
            onClick={() => setShowEmojis((prev) => !prev)}
            title="Insert emoji"
            className="p-2.5 rounded-xl bg-surface-alt hover:bg-sky-50 border border-line text-muted hover:text-primary transition-colors cursor-pointer"
          >
            <Smile className="w-5 h-5" />
          </motion.button>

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
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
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

      {/* Full-Screen Image Lightbox */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-5 right-5 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              src={lightboxImage}
              alt="Full preview"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
