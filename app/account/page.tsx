'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ImageUploader } from '@/components/common/ImageUploader';
import { useAuth } from '@/hooks/use-auth';
import { useSiteData } from '@/hooks/use-site-data';
import {
  User,
  Crown,
  Save,
  Key,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';

export default function AccountPage() {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, loading, refreshUser } = useAuth();
  const { games, settings } = useSiteData();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [notice, setNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace('/login?redirect=/account');
      return;
    }
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setAvatar(user.avatar || '');
    }
  }, [isAuthenticated, loading, user, router]);

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 4000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      showNotice('Name must be at least 2 characters.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          avatar: avatar.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showNotice(json.error || 'Failed to save profile', 'error');
        return;
      }
      await refreshUser();
      showNotice('Profile & avatar updated successfully!');
    } catch (err: any) {
      showNotice(err?.message || 'Error updating profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showNotice('New passwords do not match.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showNotice('New password must be at least 6 characters.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showNotice(json.error || 'Failed to change password', 'error');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showNotice('Password updated successfully!');
    } catch (err: any) {
      showNotice(err?.message || 'Error updating password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-white text-xs">
        <RefreshCw className="w-6 h-6 animate-spin text-rose-500 mb-2" />
        <span>Loading Profile...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar settings={settings} games={games} />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 mt-8 w-full space-y-6 pb-12">
        {notice && (
          <div
            className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
              notice.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 [html.light-theme_&]:text-emerald-700'
                : 'bg-red-500/15 border-red-500/35 text-red-300 [html.light-theme_&]:text-red-700'
            }`}
          >
            {notice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Header Banner */}
        <Card variant="glass" className="p-5 sm:p-6 border-white/20 [html.light-theme_&]:border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-rose-600 border-2 border-white/25 flex items-center justify-center text-white font-black text-xl flex-shrink-0 shadow-lg">
              {avatar ? (
                <img src={avatar} alt={name || user.name} className="w-full h-full object-cover" />
              ) : isAdmin ? (
                <Crown className="w-7 h-7" />
              ) : (
                (name || user.name || 'U').charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900 truncate">
                  {user.name}
                </h1>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  isAdmin ? 'bg-rose-600/20 text-rose-400 border border-rose-500/35' : 'bg-cyan-500/20 text-cyan-300'
                }`}>
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600 truncate mt-0.5">
                {user.email || user.phone}
              </p>
            </div>
          </div>

          <Link
            href={isAdmin ? '/admin' : '/orders'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 [html.light-theme_&]:bg-slate-100 hover:bg-white/20 text-xs font-bold text-white [html.light-theme_&]:text-slate-800 self-start sm:self-center"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAdmin ? 'Back to Admin Panel' : 'My Orders'}</span>
          </Link>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Edit Profile & Avatar */}
          <Card variant="glass" className="p-5 sm:p-6 border-white/20 [html.light-theme_&]:border-slate-200 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 [html.light-theme_&]:border-slate-200 pb-3">
              <User className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">
                Edit Profile &amp; Photo
              </h2>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <ImageUploader
                label="Profile Picture / Avatar"
                value={avatar}
                onChange={setAvatar}
                aspect="h-36"
                hint="Upload PNG/JPG avatar via ImgBB CDN or enter URL manually"
              />

              <Input
                label="Full Name *"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your display name"
                required
              />

              <Input
                label="Phone / WhatsApp Number"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
              />

              <Input
                label="Email Address (Login ID)"
                value={user.email || ''}
                disabled
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={savingProfile}
                icon={<Save className="w-4 h-4" />}
                className="w-full"
              >
                Save Profile &amp; Avatar
              </Button>
            </form>
          </Card>

          {/* Change Password */}
          <Card variant="glass" className="p-5 sm:p-6 border-white/20 [html.light-theme_&]:border-slate-200 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/10 [html.light-theme_&]:border-slate-200 pb-3">
              <Key className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">
                Change Password
              </h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <Input
                label="Current Password *"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
              />
              <Input
                label="New Password (min 6 chars) *"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                required
              />
              <Input
                label="Confirm New Password *"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                required
              />
              <Button
                type="submit"
                variant="glass"
                size="md"
                loading={savingPassword}
                className="w-full mt-2"
              >
                Update Password
              </Button>
            </form>
          </Card>
        </div>
      </main>

      <Footer settings={settings} />
    </div>
  );
}
