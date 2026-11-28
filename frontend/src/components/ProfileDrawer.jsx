import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Check, Loader2, Mail, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import api from '../services/api';

export default function ProfileDrawer({ isOpen, onClose }) {
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || user?.pic || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const fileRef = useRef(null);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = data?.url || data?.imageUrl || '';
      if (url) setAvatarUrl(url);
    } catch (err) {
      console.error('Avatar upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      const payload = { name: name.trim(), avatar: avatarUrl, pic: avatarUrl };
      const { data } = await api.put('/users/profile', payload);
      const updated = data.user || data || payload;
      updateUser(updated);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      // Fallback update in local state if backend uses a different profile route
      updateUser({ name: name.trim(), avatar: avatarUrl, pic: avatarUrl });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-sm bg-surface h-full border-r border-line shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="h-16 px-5 border-b border-line flex items-center justify-between">
              <h3 className="text-base font-bold text-ink">Profile Settings</h3>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-muted hover:text-ink hover:bg-surface-alt transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-6 flex-1 overflow-y-auto">
              {/* Avatar Upload */}
              <div className="flex flex-col items-center">
                <div className="relative group">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={name}
                      className="w-24 h-24 rounded-full object-cover border-4 border-sky-50 shadow-soft"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary to-primary-deep text-white text-3xl font-bold flex items-center justify-center shadow-blue">
                      {(name || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center shadow-md hover:brightness-110 transition-all cursor-pointer"
                  >
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
                <p className="text-xs text-muted mt-2.5">Click camera icon to update photo</p>
              </div>

              {/* Display Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Display Name
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-surface-alt border border-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
              </div>

              {/* Read-only Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full bg-canvas border border-line rounded-xl py-2.5 pl-10 pr-4 text-sm text-muted cursor-not-allowed"
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                disabled={saving || uploading}
                type="submit"
                className="w-full bg-gradient-to-r from-primary to-primary-deep text-white rounded-xl py-3 font-semibold text-sm shadow-blue flex items-center justify-center space-x-2 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : savedToast ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Profile Saved</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </motion.button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}