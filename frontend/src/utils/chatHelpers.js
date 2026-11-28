export function getChatDisplayName(chat, currentUser) {
  if (!chat) return '';
  if (chat.isGroupChat) return chat.chatName || chat.name || 'Group Chat';
  if (chat.name) return chat.name;

  const myId = currentUser?._id || currentUser?.id;
  const otherUser = chat.users?.find((u) => (u._id || u.id) !== myId);
  return otherUser?.name || 'Unknown User';
}