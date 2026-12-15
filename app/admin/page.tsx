'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AdminSidebar, AdminTab } from '@/components/features/admin/admin-sidebar';
import { KpiGrid } from '@/components/features/admin/kpi-grid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ShieldCheck,
  Plus,
  Trash2,
  Edit2,
  Check,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  ExternalLink,
  Save,
  RefreshCw,
  Flame,
  ArrowLeft,
  Crown,
  User,
  Users,
  Shield,
  Tag,
  Gamepad2,
  Package,
  Layers,
  Palette,
  Menu,
  Download,
  Key,
  Sun,
  Moon,
  Bell,
  Mail,
  MessageSquare,
  Globe,
  Activity,
  Star,
  FileDown
} from 'lucide-react';
import { StoreData, GameItem, PackageItem, CouponItem, OrderItem, HeroSlide, TrustBadge, UserProfile, AdminNotification, NotificationChannelStatus, VisitorLogItem, ReviewItem } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { downloadAdminOrdersPdf, downloadOrderInvoicePdf } from '@/lib/pdf';
import { ImageUploader } from '@/components/common/ImageUploader';
import { MultiImageUploader } from '@/components/common/MultiImageUploader';
import { Pagination, paginateItems } from '@/components/ui/pagination';
import { useAuth } from '@/hooks/use-auth';

export default function AdminPage() {
  const { user, loading: authLoading, isAuthenticated: isUserAuth, isAdmin, logout, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<string>('efootball');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [kpiDateRange, setKpiDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [notificationStatus, setNotificationStatus] = useState<NotificationChannelStatus | null>(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifDropdownRef = React.useRef<HTMLDivElement>(null);
  const lastTopOrderIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('sonic_theme') as 'dark' | 'light' | null;
    const active = savedTheme === 'dark' ? 'dark' : 'light';
    setTheme(active);
    document.documentElement.className = `${active}-theme`;
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('sonic_theme', next);
    document.documentElement.className = `${next}-theme`;
  };

  // Admin Own Profile & Password Change State
  const [adminProfileName, setAdminProfileName] = useState('');
  const [adminProfilePhone, setAdminProfilePhone] = useState('');
  const [adminProfileAvatar, setAdminProfileAvatar] = useState('');
  const [savingAdminProfile, setSavingAdminProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setAdminProfileName(user.name || '');
      setAdminProfilePhone(user.phone || '');
      setAdminProfileAvatar(user.avatar || '');
    }
  }, [user]);

  const handleSaveAdminProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminProfileName.trim() || adminProfileName.trim().length < 2) {
      showNotice('Name must be at least 2 characters', 'error');
      return;
    }
    setSavingAdminProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminProfileName.trim(),
          phone: adminProfilePhone.trim(),
          avatar: adminProfileAvatar.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await refreshUser();
        fetchStoreData(true);
        showNotice('Admin profile & avatar updated successfully!');
      } else {
        showNotice(json.error || 'Failed to update profile', 'error');
      }
    } catch (err: any) {
      showNotice(err?.message || 'Error updating profile', 'error');
    } finally {
      setSavingAdminProfile(false);
    }
  };

  // Edit / Modal States
  const [editingGame, setEditingGame] = useState<GameItem | null>(null);
  const [editingPackage, setEditingPackage] = useState<{ gameId: string; pkg: PackageItem } | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [editingTrustBadge, setEditingTrustBadge] = useState<TrustBadge | null>(null);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [creatingUser, setCreatingUser] = useState<{ name: string; email: string; phone: string; password: string; role: UserProfile['role'] } | null>(null);
  const [editingOrderNote, setEditingOrderNote] = useState<{
    orderId: string;
    status: OrderItem['status'];
    note: string;
    courierName?: string;
    trackingCode?: string;
  } | null>(null);
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'digital' | 'physical'>('all');
  const [healthCheck, setHealthCheck] = useState<{ status: string; category?: string; message?: string } | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [visitorSearch, setVisitorSearch] = useState('');
  const [visitorViewMode, setVisitorViewMode] = useState<'grouped' | 'recent'>('grouped');
  const [newFooterLinkLabel, setNewFooterLinkLabel] = useState('');
  const [newFooterLinkUrl, setNewFooterLinkUrl] = useState('');

  // Pagination States (10 items per page)
  const [gamesPage, setGamesPage] = useState(1);
  const [packagesPage, setPackagesPage] = useState(1);
  const [couponsPage, setCouponsPage] = useState(1);
  const [ordersPage, setOrdersPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [visitorsPage, setVisitorsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const targetUrl = tab === 'dashboard' ? '/admin' : `/admin?tab=${tab}`;
      window.history.replaceState(null, '', targetUrl);
    }
  };

  useEffect(() => {
    const syncTabFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as AdminTab;
      if (tabParam) {
        setActiveTab(tabParam);
      }
    };
    syncTabFromUrl();
    window.addEventListener('popstate', syncTabFromUrl);
    return () => window.removeEventListener('popstate', syncTabFromUrl);
  }, []);

  const playNotificationSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } catch {
      // Ignore browser autoplay restrictions
    }
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAdmin || user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'staff') {
      fetchStoreData(false);
      checkSystemHealth();

      // Poll every 12 seconds for live incoming orders & admin notifications
      const interval = setInterval(() => {
        fetchStoreData(true);
      }, 12000);
      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [authLoading, isAdmin, user]);

  const checkSystemHealth = async () => {
    try {
      const res = await fetch('/api/health');
      const json = await res.json();
      setHealthCheck(json);
    } catch {
      setHealthCheck({ status: 'error', message: 'Network unreachable' });
    }
  };

  const fetchStoreData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/admin/cms', { cache: 'no-store' });
      const json = await res.json();
      if (json.success) {
        const nextData: StoreData = json.data;
        const newestOrder = nextData.orders?.[0];

        if (silent && newestOrder && lastTopOrderIdRef.current && newestOrder.id !== lastTopOrderIdRef.current) {
          playNotificationSound();
          showNotice(`🔔 New Order #${newestOrder.id} (${newestOrder.gameName} - ৳${newestOrder.totalAmount})!`);
        }
        if (newestOrder?.id) {
          lastTopOrderIdRef.current = newestOrder.id;
        }

        setStoreData(nextData);
        if (json.notificationStatus) {
          setNotificationStatus(json.notificationStatus);
        }
        if (nextData.games?.length > 0 && !nextData.games.some((g: GameItem) => g.id === selectedGameId)) {
          setSelectedGameId(nextData.games[0].id);
        }
      } else if (!silent) {
        showNotice(json.error || 'Failed to sync store data', 'error');
      }
    } catch (e: any) {
      console.error('[Admin] Fetch error:', e);
      if (!silent) {
        showNotice(e.message || 'Failed to fetch CMS data', 'error');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleMarkNotificationsRead = async (ids?: string[]) => {
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_notifications_read', payload: { ids } }),
      });
      const json = await res.json();
      if (json.success && storeData) {
        const updatedNotifs = (storeData.notifications || []).map(n =>
          !ids || ids.includes(n.id) ? { ...n, read: true } : n
        );
        setStoreData({ ...storeData, notifications: updatedNotifs });
      }
    } catch {
      // ignore
    }
  };

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setSaveMessage({ text, type });
    setTimeout(() => setSaveMessage(null), 3500);
  };

  const exportOrdersCSV = (ordersList?: OrderItem[]) => {
    if (!storeData) return;
    const source = ordersList ?? storeData.orders;
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
    const headers = [
      'Order ID',
      'Date',
      'Game',
      'Packages',
      'Total (BDT)',
      'Coupon',
      'Discount (BDT)',
      'Payment Method',
      'Last Digits / TrxID',
      'Status',
      'Customer Details',
      'Admin Notes',
    ];
    const rows = source.map(o => [
      escapeCsv(o.id),
      escapeCsv(o.date),
      escapeCsv(o.gameName || ''),
      escapeCsv((o.packages || []).map(p => p.name).join('; ')),
      o.totalAmount,
      escapeCsv(o.couponCode || ''),
      o.discountAmount || 0,
      escapeCsv(o.paymentMethod),
      escapeCsv(o.senderLastDigits),
      escapeCsv(o.status),
      escapeCsv(Object.entries(o.customData || {}).map(([k, v]) => `${k}: ${v}`).join('; ')),
      escapeCsv(o.adminNotes || ''),
    ]);
    const csvString = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sonic_orders_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportAuditCSV = () => {
    if (!storeData) return;
    const headers = ['Action', 'Entity', 'Details', 'Author', 'Timestamp'];
    const rows = (storeData.auditLogs || []).map(l => [
      l.action,
      `"${(l.entity || '').replace(/"/g, '""')}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      `"${l.author}"`,
      `"${l.dateStr}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `sonic_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showNotice('Please fill in current and new password', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice('New passwords do not match', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showNotice('New password must be at least 6 characters', 'error');
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotice('Password changed successfully!', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        showNotice(data.error || 'Failed to change password', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Network error changing password', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeData) return;

    let settingsToSave = storeData.settings;
    if (newFooterLinkLabel.trim() && newFooterLinkUrl.trim()) {
      const appendedLink = {
        id: `flink-${Date.now()}`,
        label: newFooterLinkLabel.trim(),
        url: newFooterLinkUrl.trim(),
      };
      settingsToSave = {
        ...storeData.settings,
        footerCustomLinks: [...(storeData.settings.footerCustomLinks || []), appendedLink],
      };
      setNewFooterLinkLabel('');
      setNewFooterLinkUrl('');
    }

    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          payload: { settings: settingsToSave, trustBadges: storeData.trustBadges },
          author: user?.name || 'Admin'
        })
      });
      const json = await res.json();
      if (json.success) {
        if (json.data) {
          setStoreData(json.data);
        } else {
          fetchStoreData();
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('sonic:site-data-updated'));
        }
        showNotice('Site branding and settings updated successfully!');
      } else {
        showNotice(json.error || 'Failed to update settings', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Network error saving settings', 'error');
    }
  };

  const handleSaveGame = async (game: GameItem) => {
    if (game.product_type === 'physical_gadget') {
      const firstPkg = (game.packages || [])[0];
      if (!firstPkg || !firstPkg.price || Number(firstPkg.price) <= 0) {
        showNotice('Please enter a valid Selling Price (৳ > 0) for this gadget.', 'error');
        return;
      }
    }
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_game', payload: game, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`${game.product_type === 'physical_gadget' ? 'Product' : 'Game'} '${game.name}' saved successfully!`);
        setEditingGame(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to save product', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error saving product', 'error');
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    if (!confirm('Are you sure you want to permanently delete this game?')) return;
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_game', payload: { id: gameId }, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice('Game deleted successfully!');
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete game', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting game', 'error');
    }
  };

  const handleSavePackage = async (gameId: string, pkg: PackageItem) => {
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_package', payload: { gameId, pkg }, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`Package '${pkg.name}' saved successfully!`);
        setEditingPackage(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to save package', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error saving package', 'error');
    }
  };

  const handleDeletePackage = async (gameId: string, pkgId: string) => {
    if (!confirm('Are you sure you want to delete this package?')) return;
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_package', payload: { gameId, pkgId }, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice('Package deleted successfully!');
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete package', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting package', 'error');
    }
  };

  const handleSaveCoupon = async (coupon: CouponItem) => {
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_coupon', payload: coupon, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`Coupon '${coupon.code}' saved successfully!`);
        setEditingCoupon(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to save coupon', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error saving coupon', 'error');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return;
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_coupon', payload: { id }, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice('Coupon deleted successfully!');
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete coupon', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting coupon', 'error');
    }
  };

  const handleSaveSlide = async (slide: HeroSlide) => {
    if (!storeData) return;
    const currentSlides = storeData.settings.slides || [];
    const exists = currentSlides.some(s => s.id === slide.id);
    const updatedSlides = exists
      ? currentSlides.map(s => (s.id === slide.id ? slide : s))
      : [...currentSlides, slide];

    const updatedSettings = { ...storeData.settings, slides: updatedSlides };
    setStoreData({ ...storeData, settings: updatedSettings });

    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          payload: { settings: updatedSettings, trustBadges: storeData.trustBadges },
          author: user?.name || 'Admin'
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`Hero slide '${slide.title}' saved successfully!`);
        setEditingSlide(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to save hero slide', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error saving slide', 'error');
    }
  };

  const handleDeleteSlide = async (slideId: string) => {
    if (!storeData) return;
    if (!confirm('Are you sure you want to delete this hero slide?')) return;
    const updatedSlides = (storeData.settings.slides || []).filter(s => s.id !== slideId);
    const updatedSettings = { ...storeData.settings, slides: updatedSlides };
    setStoreData({ ...storeData, settings: updatedSettings });

    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          payload: { settings: updatedSettings, trustBadges: storeData.trustBadges },
          author: user?.name || 'Admin'
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotice('Hero slide deleted successfully!');
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete slide', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting slide', 'error');
    }
  };

  const handleSaveTrustBadge = async (badge: TrustBadge) => {
    if (!storeData) return;
    const currentBadges = storeData.trustBadges || [];
    const exists = currentBadges.some(b => b.id === badge.id);
    const updatedBadges = exists
      ? currentBadges.map(b => (b.id === badge.id ? badge : b))
      : [...currentBadges, badge];
    setStoreData({ ...storeData, trustBadges: updatedBadges });

    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          payload: { settings: storeData.settings, trustBadges: updatedBadges },
          author: user?.name || 'Admin'
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`Trust badge '${badge.title}' saved successfully!`);
        setEditingTrustBadge(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to save trust badge', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error saving badge', 'error');
    }
  };

  const handleDeleteTrustBadge = async (badgeId: string) => {
    if (!storeData) return;
    if (!confirm('Are you sure you want to delete this trust badge?')) return;
    const updatedBadges = (storeData.trustBadges || []).filter(b => b.id !== badgeId);
    setStoreData({ ...storeData, trustBadges: updatedBadges });

    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          payload: { settings: storeData.settings, trustBadges: updatedBadges },
          author: user?.name || 'Admin'
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotice('Trust badge deleted successfully!');
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete trust badge', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting trust badge', 'error');
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderItem['status'],
    adminNote?: string,
    courierName?: string,
    trackingCode?: string
  ) => {
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          status,
          ...(adminNote !== undefined ? { adminNote } : {}),
          ...(courierName !== undefined ? { courierName } : {}),
          ...(trackingCode !== undefined ? { trackingCode } : {}),
          author: user?.name || 'Admin',
        }),
      });
      const json = await res.json();
      if (json.success) {
        setStoreData(prev =>
          prev
            ? {
                ...prev,
                orders: prev.orders.map(o =>
                  o.id === orderId ? { ...o, status: json.order?.status || status } : o
                ),
              }
            : prev
        );
        showNotice(`Order ${orderId} updated to '${status}'!`);
        setEditingOrderNote(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to update order status', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error updating order', 'error');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm(`Are you sure you want to permanently delete order ${orderId}?`)) return;
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_order', payload: { id: orderId }, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`Order ${orderId} deleted successfully!`);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete order', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting order', 'error');
    }
  };

  const handleSaveUser = async (targetUser: UserProfile) => {
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_user', payload: targetUser, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`User '${targetUser.name}' (${targetUser.role}) updated successfully!`);
        setEditingUser(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to update user', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error updating user profile', 'error');
    }
  };

  const handleCreateUser = async (newUserPayload: { name: string; email: string; phone: string; password: string; role: UserProfile['role'] }) => {
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_user', payload: newUserPayload, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`Account '${newUserPayload.email}' created with role '${newUserPayload.role}'!`);
        setCreatingUser(null);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to create user', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error creating user', 'error');
    }
  };

  const handleDeleteUser = async (userId: string, label: string) => {
    if (!confirm(`Are you sure you want to permanently delete user '${label}'?`)) return;
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_user', payload: { id: userId }, author: user?.name || 'Admin' })
      });
      const json = await res.json();
      if (json.success) {
        showNotice(`User '${label}' deleted successfully!`);
        fetchStoreData();
      } else {
        showNotice(json.error || 'Failed to delete user', 'error');
      }
    } catch (e: any) {
      showNotice(e.message || 'Error deleting user', 'error');
    }
  };

  // Show spinner while auth session is hydrating on reload
  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-white text-xs">
        <RefreshCw className="w-6 h-6 animate-spin text-rose-500 mb-2" />
        <span className="font-bold text-gray-300">Verifying Session...</span>
      </div>
    );
  }

  // Admin Access Gate: Direct role verification (No PIN required)
  const hasAdminAccess = isAdmin || user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'staff';
  if (!hasAdminAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card variant="glass" className="w-full max-w-sm p-6 text-center space-y-4 border-white/20 [html.light-theme_&]:border-black/10 shadow-2xl backdrop-blur-3xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-600 flex items-center justify-center mx-auto text-white mb-2 shadow-lg shadow-rose-950/40 font-black">
            ⚡
          </div>
          <h2 className="text-lg font-black text-white [html.light-theme_&]:text-slate-900">Sonic’s E-Shop Admin</h2>
          <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-600 mt-0.5 leading-relaxed">
            {isUserAuth 
              ? `Signed in as ${user?.email || user?.name} (${user?.role}). Administrator privileges are required to access this control center.`
              : 'Please log in with an authorized Administrator Google or Email account to access the Control Center.'
            }
          </p>

          <Link
            href="/login?redirect=/admin"
            className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40 transition-all cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span>{isUserAuth ? 'Switch to Admin Account' : 'Login with Admin Account'}</span>
          </Link>
        </Card>
      </div>
    );
  }

  if (loading || !storeData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-white text-xs">
        <RefreshCw className="w-6 h-6 animate-spin text-rose-500 mb-2" />
        <span className="font-bold text-gray-300">Synchronizing Control Center...</span>
      </div>
    );
  }

  const nowMs = Date.now();
  const filteredOrdersByDate = storeData.orders.filter(o => {
    if (kpiDateRange === 'today') {
      return (nowMs - (o.timestamp || 0)) <= 24 * 60 * 60 * 1000;
    }
    if (kpiDateRange === '7d') {
      return (nowMs - (o.timestamp || 0)) <= 7 * 24 * 60 * 60 * 1000;
    }
    if (kpiDateRange === '30d') {
      return (nowMs - (o.timestamp || 0)) <= 30 * 24 * 60 * 60 * 1000;
    }
    return true;
  });

  const pendingOrders = storeData.orders.filter(o => o.status === 'Pending');
  const completedOrders = filteredOrdersByDate.filter(o => o.status === 'Completed' || o.status === 'Delivered');
  const totalRevenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="w-full min-h-screen max-w-[1440px] mx-auto flex flex-col lg:flex-row p-2.5 sm:p-4 lg:p-6 gap-4 lg:gap-6 overflow-x-hidden">
      {/* Toast Notification */}
      {saveMessage && (
        <div
          className={`fixed top-4 right-4 z-[140] px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-2xl backdrop-blur-xl animate-bounce ${
            saveMessage.type === 'success'
              ? 'bg-emerald-600/95 text-white border border-emerald-400/40'
              : 'bg-red-600/95 text-white border border-red-400/40'
          }`}
        >
          {saveMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-200" /> : <AlertTriangle className="w-4 h-4 text-red-200" />}
          <span>{saveMessage.text}</span>
        </div>
      )}

      {/* Admin Sidebar Navigation */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        pendingOrdersCount={pendingOrders.length}
        onLogout={logout}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 space-y-5 sm:space-y-6">
        {/* Executive Top Control Bar (Responsive 320px - 1440px) */}
        <header className="relative z-30 flex items-center justify-between gap-2 p-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/[0.05] [html.light-theme_&]:bg-white/90 border border-white/15 [html.light-theme_&]:border-slate-200 backdrop-blur-xl shadow-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/10 [html.light-theme_&]:bg-slate-100 hover:bg-white/20 text-white [html.light-theme_&]:text-slate-800 cursor-pointer flex-shrink-0"
              aria-label="Open Admin Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-white [html.light-theme_&]:text-slate-900 truncate">
                  {{
                    dashboard: 'Overview & KPIs',
                    site_cms: 'Site Branding & Info',
                    hero_slides: 'Hero Carousel Slides',
                    trust_badges: 'Trust Badges & Perks',
                    games: 'Games & Top-Ups',
                    gadgets: 'Gaming Gadgets',
                    packages: 'Packages & Prices',
                    coupons: 'Discount Coupons',
                    orders: 'Live Orders Hub',
                    users: 'Users & Roles',
                    reviews: 'Customer Reviews',
                    visitors: 'Traffic & Locations',
                    history: 'Audit History Logs',
                    settings: 'Admin Security',
                  }[activeTab] || activeTab}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 [html.light-theme_&]:text-emerald-700 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live DB
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => handleSelectTab('settings')}
              className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.06] [html.light-theme_&]:bg-slate-100 hover:bg-white/15 border border-white/10 [html.light-theme_&]:border-slate-200 text-[11px] cursor-pointer transition-colors"
              title="Edit Admin Profile & Avatar"
            >
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-5 h-5 rounded-full object-cover border border-white/20" />
              ) : (
                <Crown className="w-3.5 h-3.5 text-rose-400 [html.light-theme_&]:text-rose-600" />
              )}
              <span className="font-bold text-white [html.light-theme_&]:text-slate-900 max-w-[120px] truncate">{user?.name || 'Admin'}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600/20 text-rose-400 [html.light-theme_&]:text-rose-600 font-black uppercase text-[9px]">{user?.role}</span>
            </button>

            {/* Live Order Notification Bell */}
            {(() => {
              const allNotifs = storeData.notifications || [];
              const unreadCount = allNotifs.filter(n => !n.read).length;
              return (
                <div ref={notifDropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsNotifOpen(prev => !prev)}
                    className="relative p-2 rounded-xl bg-white/[0.07] [html.light-theme_&]:bg-slate-100 hover:bg-white/15 [html.light-theme_&]:hover:bg-slate-200 border border-white/10 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700 transition-colors cursor-pointer"
                    title="Order Notifications"
                    aria-label="Order Notifications"
                  >
                    <Bell className={`w-4 h-4 ${unreadCount > 0 ? 'text-rose-400 [html.light-theme_&]:text-rose-600' : ''}`} />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center shadow-md">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {isNotifOpen && (
                    <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-[#0a101f]/95 [html.light-theme_&]:bg-white/95 border border-white/20 [html.light-theme_&]:border-slate-200 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl z-50 space-y-2.5">
                      <div className="flex items-center justify-between border-b border-white/10 [html.light-theme_&]:border-slate-200 pb-2">
                        <span className="text-xs font-black text-white [html.light-theme_&]:text-slate-900">
                          Order Alerts ({unreadCount} unread)
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMarkNotificationsRead()}
                            className="text-[10px] font-bold text-rose-400 hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      {allNotifs.length === 0 ? (
                        <div className="py-6 text-center text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500">
                          No order notifications yet. New orders appear here live.
                        </div>
                      ) : (
                        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-0.5">
                          {allNotifs.slice(0, 12).map((n: AdminNotification) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                if (!n.read) handleMarkNotificationsRead([n.id]);
                                setIsNotifOpen(false);
                                handleSelectTab('orders');
                              }}
                              className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                                n.read
                                  ? 'bg-white/[0.02] [html.light-theme_&]:bg-slate-50 border-white/5 [html.light-theme_&]:border-slate-100 opacity-75'
                                  : 'bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/15'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-extrabold text-white [html.light-theme_&]:text-slate-900 truncate">
                                  {n.title}
                                </span>
                                {!n.read && <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />}
                              </div>
                              <p className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600 mt-0.5 line-clamp-2">
                                {n.message}
                              </p>
                              <div className="text-[9px] text-gray-400 mt-1 font-mono">{n.dateStr}</div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <Link
              href="/"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-400 [html.light-theme_&]:text-rose-600 border border-rose-500/30 text-[11px] font-extrabold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Store</span>
            </Link>
          </div>
        </header>
        {/* OVERVIEW & KPIS TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Dashboard Overview</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Live store metrics, revenue tracking, and quick management links</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchStoreData(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white [html.light-theme_&]:text-slate-800 [html.light-theme_&]:bg-black/5 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                {/* Date Range Filter */}
                <div className="flex items-center gap-1 bg-white/5 [html.light-theme_&]:bg-black/5 p-1 rounded-2xl border border-white/10">
                  {(['all', 'today', '7d', '30d'] as const).map(range => (
                    <button
                      key={range}
                      type="button"
                      onClick={() => setKpiDateRange(range)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        kpiDateRange === range
                          ? 'bg-rose-600 text-white shadow-md'
                          : 'text-[#334155] hover:text-[#0F172A]'
                      }`}
                    >
                      {range === 'all' ? 'All Time' : range === 'today' ? 'Today' : range === '7d' ? '7 Days' : '30 Days'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <KpiGrid
              totalRevenue={totalRevenue}
              completedOrdersCount={completedOrders.length}
              pendingOrdersCount={pendingOrders.length}
              activeGamesCount={storeData.games.length}
              activeCouponsCount={storeData.coupons.filter(c => c.active).length}
              totalCouponsCount={storeData.coupons.length}
            />

            {/* Live Visitor Location & Traffic Snapshot (No IP exposed) */}
            {(() => {
              const visitors = storeData.visitors || [];
              const uniqueVisitors = new Set(visitors.map(v => v.visitorKey || v.id)).size;
              const todayStart = Date.now() - 24 * 60 * 60 * 1000;
              const activeCutoff = Date.now() - 5 * 60 * 1000;
              const todayUnique = new Set(visitors.filter(v => v.timestamp >= todayStart).map(v => v.visitorKey || v.id)).size;
              const activeNow = new Set(visitors.filter(v => v.timestamp >= activeCutoff).map(v => v.visitorKey || v.id)).size;
              return (
                <Card variant="glass" className="p-4 border-white/15 [html.light-theme_&]:border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
                        <Globe className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] text-gray-400 [html.light-theme_&]:text-slate-500 font-bold uppercase">Unique Visitors</div>
                        <div className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">{uniqueVisitors} <span className="text-[11px] font-semibold text-gray-400">({todayUnique} today)</span></div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] text-gray-400 [html.light-theme_&]:text-slate-500 font-bold uppercase">Active Now (5m)</div>
                        <div className="text-sm font-black text-emerald-400 [html.light-theme_&]:text-emerald-700">{activeNow} online</div>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('visitors')}
                    className="text-xs font-bold text-rose-400 hover:text-rose-300 cursor-pointer self-start sm:self-center"
                  >
                    View Locations &amp; Devices →
                  </button>
                </Card>
              );
            })()}

            {/* Recent Orders Overview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">Recent Order Activity</h3>
                <button
                  onClick={() => handleSelectTab('orders')}
                  className="text-xs font-bold text-rose-500 hover:text-rose-400 cursor-pointer"
                >
                  View All Orders →
                </button>
              </div>

              <div className="space-y-2">
                {storeData.orders.slice(0, 5).map(order => (
                  <Card key={order.id} variant="glass" className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-white [html.light-theme_&]:text-slate-900">{order.id}</span>
                        <span className="text-gray-400">• {order.gameName}</span>
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {order.packages.map(p => p.name).join(', ')} • <strong>{formatCurrency(order.totalAmount)}</strong> via {order.paymentMethod}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        order.status === 'Completed' || order.status === 'Delivered'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : order.status === 'Processing'
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : order.status === 'Pending'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-white/10 text-white'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SITE CMS & BRANDING TAB */}
        {activeTab === 'site_cms' && (
          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white [html.light-theme_&]:text-slate-900">Site Branding & CMS Settings</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Update logo, hero fallback banner, header ticker text, and payment account numbers</p>
              </div>
              <Button variant="primary" size="md" type="submit" icon={<Save className="w-4 h-4" />} className="w-full sm:w-auto">
                Save Changes
              </Button>
            </div>

            <Card variant="glass" className="p-4 sm:p-5 space-y-3 border-white/15 [html.light-theme_&]:border-slate-200/80">
              <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-500" />
                Header Notice Marquee Ticker
              </h3>
              <textarea
                rows={2}
                value={storeData.settings.tickerText}
                onChange={e =>
                  setStoreData({
                    ...storeData,
                    settings: { ...storeData.settings, tickerText: e.target.value }
                  })
                }
                className="w-full p-3 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 focus:outline-none focus:border-rose-500 font-medium"
                placeholder="Enter live announcement text displayed in top ticker capsule..."
              />
            </Card>

            <Card variant="glass" className="p-4 sm:p-5 space-y-5 border-white/15 [html.light-theme_&]:border-slate-200/80">
              <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">Branding & Direct Image Uploads (ImgBB CDN)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <ImageUploader
                  label="Official Store Logo"
                  value={storeData.settings.logo || ''}
                  onChange={url =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, logo: url }
                    })
                  }
                  aspect="h-24"
                  fit="contain"
                  hint="Recommended: transparent PNG/WEBP (e.g. 240×64px) — renders in Navbar at h-8 to h-10"
                />

                <ImageUploader
                  label="Hero Banner Image"
                  value={storeData.settings.heroBanner}
                  onChange={url =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, heroBanner: url }
                    })
                  }
                  aspect="h-44"
                  fit="cover"
                  hint="Upload wide graphic banner (e.g. 1920x640) to ImgBB CDN"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-white/10 [html.light-theme_&]:border-slate-200">
                <Input
                  label="Store Name (Site Title)"
                  value={storeData.settings.siteName}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, siteName: e.target.value }
                    })
                  }
                />
                <Input
                  label="Hero Headline Title"
                  value={storeData.settings.heroTitle || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, heroTitle: e.target.value }
                    })
                  }
                />
                <Input
                  label="Hero Subtitle"
                  value={storeData.settings.heroSubtitle || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, heroSubtitle: e.target.value }
                    })
                  }
                />
              </div>
            </Card>

            <Card variant="glass" className="p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">Payment Accounts (Send Money)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="bKash Personal Number"
                  value={storeData.settings.bkashNumber}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, bkashNumber: e.target.value }
                    })
                  }
                />
                <Input
                  label="Nagad Personal Number"
                  value={storeData.settings.nagadNumber}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, nagadNumber: e.target.value }
                    })
                  }
                />
              </div>
            </Card>

            <Card variant="glass" className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">Delivery Fees &amp; Cash on Delivery (Gaming Gadgets)</h3>
                <p className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500 mt-0.5">
                  Configure district delivery charges and COD availability for physical gaming gadgets (COD is always hidden for UC/digital orders).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Inside Dhaka Fee (BDT)"
                  type="number"
                  value={String(storeData.settings.insideDhakaDeliveryFee ?? 70)}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, insideDhakaDeliveryFee: Number(e.target.value) || 0 }
                    })
                  }
                />
                <Input
                  label="Outside Dhaka Fee (BDT)"
                  type="number"
                  value={String(storeData.settings.outsideDhakaDeliveryFee ?? 130)}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, outsideDhakaDeliveryFee: Number(e.target.value) || 0 }
                    })
                  }
                />
                <Input
                  label="Free Delivery Min Order (0 = Off)"
                  type="number"
                  value={String(storeData.settings.freeDeliveryMinOrder ?? 0)}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, freeDeliveryMinOrder: Number(e.target.value) || 0 }
                    })
                  }
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-white [html.light-theme_&]:text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeData.settings.enableCodForGadgets !== false}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, enableCodForGadgets: e.target.checked }
                    })
                  }
                  className="rounded accent-rose-600"
                />
                <span>Enable Cash on Delivery (COD) for Pure Physical Gadget Carts</span>
              </label>
            </Card>

            <Card variant="glass" className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">Customer Support &amp; Social Links</h3>
                <p className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500 mt-0.5">
                  All URLs added here are automatically displayed as live clickable buttons in the Navbar &amp; Footer. Leave blank to hide.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Input
                  label="Support Phone Number"
                  placeholder="01733185830"
                  value={storeData.settings.supportPhone || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, supportPhone: e.target.value }
                    })
                  }
                />
                <Input
                  label="WhatsApp URL (wa.me)"
                  placeholder="https://wa.me/8801733185830"
                  value={storeData.settings.whatsappUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, whatsappUrl: e.target.value }
                    })
                  }
                />
                <Input
                  label="Facebook Page URL"
                  placeholder="https://facebook.com/yourpage"
                  value={storeData.settings.facebookUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, facebookUrl: e.target.value }
                    })
                  }
                />
                <Input
                  label="YouTube Channel URL"
                  placeholder="https://youtube.com/@yourchannel"
                  value={storeData.settings.youtubeUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, youtubeUrl: e.target.value }
                    })
                  }
                />
                <Input
                  label="Telegram URL"
                  placeholder="https://t.me/yourchannel"
                  value={storeData.settings.telegramUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, telegramUrl: e.target.value }
                    })
                  }
                />
                <Input
                  label="Instagram URL"
                  placeholder="https://instagram.com/yourprofile"
                  value={storeData.settings.instagramUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, instagramUrl: e.target.value }
                    })
                  }
                />
                <Input
                  label="TikTok URL"
                  placeholder="https://tiktok.com/@yourhandle"
                  value={storeData.settings.tiktokUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, tiktokUrl: e.target.value }
                    })
                  }
                />
                <Input
                  label="Discord Server URL"
                  placeholder="https://discord.gg/invite"
                  value={storeData.settings.discordUrl || ''}
                  onChange={e =>
                    setStoreData({
                      ...storeData,
                      settings: { ...storeData.settings, discordUrl: e.target.value }
                    })
                  }
                />
              </div>
            </Card>

            <Card variant="glass" className="p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">Footer Text &amp; Custom Links CMS</h3>
                <p className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500 mt-0.5">
                  Customize your footer description, copyright, payment text, developer credit, and add extra clickable URLs to Footer Quick Links.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700 block mb-1.5">
                    Footer Brand Description
                  </label>
                  <textarea
                    rows={2}
                    value={storeData.settings.footerDescription || ''}
                    onChange={e =>
                      setStoreData({
                        ...storeData,
                        settings: { ...storeData.settings, footerDescription: e.target.value }
                      })
                    }
                    className="w-full p-3 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 focus:outline-none focus:border-rose-500"
                    placeholder="Official eFootball Coins, PUBG Mobile UC, and Roblox Robux instant top-up in Bangladesh."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Footer Copyright Line"
                    placeholder="© 2026 Sonic's E-Shop. All rights reserved."
                    value={storeData.settings.footerCopyright || ''}
                    onChange={e =>
                      setStoreData({
                        ...storeData,
                        settings: { ...storeData.settings, footerCopyright: e.target.value }
                      })
                    }
                  />
                  <Input
                    label="Payment Partners Text"
                    placeholder="bKash • Nagad • Rocket • Instant Delivery"
                    value={storeData.settings.footerPaymentLabel || ''}
                    onChange={e =>
                      setStoreData({
                        ...storeData,
                        settings: { ...storeData.settings, footerPaymentLabel: e.target.value }
                      })
                    }
                  />
                  <Input
                    label="Developer Credit Name"
                    placeholder="ASIF IQBAL"
                    value={storeData.settings.footerDeveloperText || ''}
                    onChange={e =>
                      setStoreData({
                        ...storeData,
                        settings: { ...storeData.settings, footerDeveloperText: e.target.value }
                      })
                    }
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 [html.light-theme_&]:border-slate-200 space-y-3">
                <div className="text-xs font-bold text-white [html.light-theme_&]:text-slate-900">
                  Custom Footer Links (Shown in Footer Quick Links)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-4">
                    <Input
                      label="Link Title"
                      placeholder="e.g. Messenger Support"
                      value={newFooterLinkLabel}
                      onChange={e => setNewFooterLinkLabel(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <Input
                      label="Link URL"
                      placeholder="https://m.me/yourpage or /games"
                      value={newFooterLinkUrl}
                      onChange={e => setNewFooterLinkUrl(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Button
                      type="button"
                      variant="glass"
                      size="md"
                      className="w-full"
                      icon={<Plus className="w-4 h-4" />}
                      onClick={() => {
                        const label = newFooterLinkLabel.trim();
                        const url = newFooterLinkUrl.trim();
                        if (!label || !url) {
                          showNotice('Enter both Link Title and Link URL before adding.', 'error');
                          return;
                        }
                        const currentLinks = storeData.settings.footerCustomLinks || [];
                        setStoreData({
                          ...storeData,
                          settings: {
                            ...storeData.settings,
                            footerCustomLinks: [
                              ...currentLinks,
                              { id: `flink-${Date.now()}`, label, url }
                            ]
                          }
                        });
                        setNewFooterLinkLabel('');
                        setNewFooterLinkUrl('');
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {(storeData.settings.footerCustomLinks || []).length > 0 && (
                  <div className="space-y-1.5">
                    {(storeData.settings.footerCustomLinks || []).map(link => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white/[0.04] [html.light-theme_&]:bg-slate-100 border border-white/10 [html.light-theme_&]:border-slate-200 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-white [html.light-theme_&]:text-slate-900">{link.label}</span>
                          <span className="text-gray-400 mx-2">→</span>
                          <span className="font-mono text-[11px] text-cyan-300 [html.light-theme_&]:text-cyan-700 break-all">{link.url}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setStoreData({
                              ...storeData,
                              settings: {
                                ...storeData.settings,
                                footerCustomLinks: (storeData.settings.footerCustomLinks || []).filter(
                                  l => l.id !== link.id
                                )
                              }
                            })
                          }
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer flex-shrink-0"
                          aria-label={`Remove ${link.label}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            <Button variant="primary" size="md" type="submit" icon={<Save className="w-4 h-4" />}>
              Save Changes
            </Button>
          </form>
        )}

        {/* HERO SLIDES TAB */}
        {activeTab === 'hero_slides' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Hero Carousel Slides CMS</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Manage homepage banner slides, titles, delivery badges, and direct links</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-4 h-4" />}
                onClick={() =>
                  setEditingSlide({
                    id: `slide-${Date.now()}`,
                    gameId: storeData.games[0]?.id || 'efootball',
                    slug: storeData.games[0]?.slug || 'efootball-coin',
                    title: 'New Game Top-Up',
                    subtitle: 'Instant delivery with 100% account protection.',
                    badge: '⚡ 1-10 MINS',
                    deliveryTime: '1-10 Mins',
                    image: '/banner.webp',
                    color: '#e11d48'
                  })
                }
              >
                Add New Slide
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(storeData.settings.slides || []).map((slide, idx) => (
                <Card key={slide.id || idx} variant="glass" className="overflow-hidden p-0 flex flex-col justify-between border-white/15">
                  <div className="relative aspect-[21/9] w-full bg-black/40 overflow-hidden">
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="w-full h-full object-cover"
                      onError={(e: any) => (e.target.src = '/banner.webp')}
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white backdrop-blur-md shadow-md">
                        {slide.badge}
                      </span>
                    </div>
                    <div className="absolute bottom-2 right-2 text-[10px] font-mono font-bold bg-black/80 px-2 py-0.5 rounded text-white">
                      ⏱ {slide.deliveryTime}
                    </div>
                  </div>

                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">{slide.title}</h4>
                      <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-600 line-clamp-2 mt-1">{slide.subtitle}</p>
                      <div className="text-[11px] text-rose-400 font-mono mt-2">
                        Game Link: /{slide.slug}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10 [html.light-theme_&]:border-black/10">
                      <Button
                        variant="glass"
                        size="sm"
                        icon={<Edit2 className="w-3.5 h-3.5" />}
                        onClick={() => setEditingSlide({ ...slide })}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => handleDeleteSlide(slide.id)}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Slide Edit Modal */}
            <Modal
              isOpen={Boolean(editingSlide)}
              onClose={() => setEditingSlide(null)}
              title="Edit Hero Slide"
            >
              {editingSlide && (
                <div className="space-y-4">
                  <ImageUploader
                    label="Slide Banner Graphic (ImgBB Upload)"
                    value={editingSlide.image}
                    onChange={url => setEditingSlide({ ...editingSlide, image: url })}
                    aspect="aspect-[21/9]"
                    hint="Drag & drop or browse image file to upload directly to ImgBB CDN"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Slide Title"
                      value={editingSlide.title}
                      onChange={e => setEditingSlide({ ...editingSlide, title: e.target.value })}
                    />
                    <Input
                      label="Top Badge Text"
                      value={editingSlide.badge}
                      onChange={e => setEditingSlide({ ...editingSlide, badge: e.target.value })}
                      placeholder="e.g. ⚡ HOT TOP-UP"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Delivery Time"
                      value={editingSlide.deliveryTime}
                      onChange={e => setEditingSlide({ ...editingSlide, deliveryTime: e.target.value })}
                      placeholder="e.g. 1-10 Mins"
                    />
                    <div>
                      <label className="block text-xs font-bold text-[#0F172A] mb-1.5">Target Product / Game *</label>
                      <select
                        value={editingSlide.gameId}
                        onChange={e => {
                          const found = storeData.games.find(g => g.id === e.target.value);
                          if (found) {
                            setEditingSlide({
                              ...editingSlide,
                              gameId: found.id,
                              slug: found.slug
                            });
                          }
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-[#0F172A] font-bold"
                      >
                        <option value="" disabled>-- Select Target Product / Game --</option>
                        {storeData.games.map(g => (
                          <option key={g.id} value={g.id} className="bg-white text-[#0F172A]">
                            {g.name} (/{g.slug})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800 mb-1.5">Subtitle / Description</label>
                    <textarea
                      rows={2}
                      value={editingSlide.subtitle}
                      onChange={e => setEditingSlide({ ...editingSlide, subtitle: e.target.value })}
                      className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white [html.light-theme_&]:text-slate-900 [html.light-theme_&]:bg-black/5 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingSlide(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handleSaveSlide(editingSlide)}>
                      Save Slide
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
        )}

        {/* TRUST BADGES TAB */}
        {activeTab === 'trust_badges' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Trust Badges & Perks CMS</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Add, edit, or delete feature highlights in the homepage 'Why Choose Sonic’s E-Shop' section</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-4 h-4" />}
                onClick={() =>
                  setEditingTrustBadge({
                    id: `b-${Date.now()}`,
                    title: 'New Perk Title',
                    sub: 'Short subtitle description',
                    icon: 'shield'
                  })
                }
              >
                Add Trust Badge
              </Button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(storeData.trustBadges || []).map((badge, idx) => {
                const iconKey = (badge.icon || '').toLowerCase();
                const emoji = iconKey.includes('shield') ? '🛡️' : iconKey.includes('zap') ? '⚡' : iconKey.includes('head') ? '🎧' : '👥';
                return (
                  <Card key={badge.id || idx} variant="glass" className="p-3.5 flex flex-col justify-between space-y-2.5 border-white/15">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-black">{emoji}</span>
                      <span className="text-[10px] font-mono text-gray-400">#{badge.id}</span>
                    </div>

                    <div>
                      <h4 className="text-xs font-black text-white [html.light-theme_&]:text-slate-900 line-clamp-1">{badge.title}</h4>
                      <p className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600 mt-0.5 line-clamp-2">{badge.sub || (badge as any).subtitle}</p>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex justify-end gap-1.5">
                      <Button
                        variant="glass"
                        size="sm"
                        icon={<Edit2 className="w-3.5 h-3.5" />}
                        onClick={() => setEditingTrustBadge({ ...badge, sub: badge.sub || (badge as any).subtitle || '' })}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => handleDeleteTrustBadge(badge.id)}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Trust Badge Edit Modal */}
            <Modal
              isOpen={Boolean(editingTrustBadge)}
              onClose={() => setEditingTrustBadge(null)}
              title="Edit Trust Feature"
            >
              {editingTrustBadge && (
                <div className="space-y-4">
                  <Input
                    label="Feature Title"
                    value={editingTrustBadge.title}
                    onChange={e => setEditingTrustBadge({ ...editingTrustBadge, title: e.target.value })}
                  />

                  <Input
                    label="Subtitle / Description"
                    value={editingTrustBadge.sub || ''}
                    onChange={e => setEditingTrustBadge({ ...editingTrustBadge, sub: e.target.value })}
                  />

                  <div>
                    <label className="block text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800 mb-1.5">Select Icon</label>
                    <select
                      value={editingTrustBadge.icon}
                      onChange={e => setEditingTrustBadge({ ...editingTrustBadge, icon: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-white/10 [html.light-theme_&]:bg-black/5 border border-white/15 [html.light-theme_&]:border-black/15 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
                    >
                      <option value="shield" className="bg-black text-white">🛡️ Shield (Security & Trust)</option>
                      <option value="zap" className="bg-black text-white">⚡ Zap (Fast Instant Delivery)</option>
                      <option value="headset" className="bg-black text-white">🎧 Headset (24/7 Gamer Support)</option>
                      <option value="users" className="bg-black text-white">👥 Users (100K+ Verified Gamers)</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingTrustBadge(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handleSaveTrustBadge(editingTrustBadge)}>
                      Save Feature
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
        )}

        {/* GAMES & GAMING GADGETS TAB */}
        {(activeTab === 'games' || activeTab === 'gadgets') && (() => {
          const isGadgetsTab = activeTab === 'gadgets';
          const catalogItems = isGadgetsTab
            ? storeData.games.filter(g => g.product_type === 'physical_gadget')
            : storeData.games;
          const openNewGadgetModal = () =>
            setEditingGame({
              id: `gadget-${Date.now()}`,
              slug: `new-gadget-${Date.now()}`,
              name: 'New Gaming Gadget',
              name_bn: 'নতুন গেমিং গ্যাজেট',
              category: 'gadgets',
              category_name: 'Gaming Gadgets',
              brand: 'Sonic Gear',
              warranty: '7 Days Replacement',
              badge: 'NEW GEAR',
              badge_color: '#E11D48',
              poster: '/banner.webp',
              gallery: [],
              icon: '🎧',
              product_type: 'physical_gadget',
              delivery_time: '1-3 Days',
              trust_tag: 'Genuine Product',
              description: '## Key Highlights\n- **Ultra-low latency** pro gaming performance\n- **7 Days** official replacement warranty',
              specs: [
                { label: 'Connectivity', value: 'Wireless 2.4GHz / USB-C' },
                { label: 'Warranty', value: '7 Days Replacement' },
              ],
              active: true,
              rules: [],
              custom_fields: [],
              packages: [
                {
                  id: `pkg-${Date.now()}`,
                  name: 'Standard',
                  price: 0,
                  stock: true,
                },
              ]
            });
          return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white [html.light-theme_&]:text-slate-900">
                  {isGadgetsTab ? 'Gaming Gadgets' : 'Games & Top-Ups'}
                </h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">
                  {isGadgetsTab
                    ? 'Manage physical gaming gear, pricing, multiple photos, specs & descriptions'
                    : 'Manage game titles, posters, delivery windows, and descriptions'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={isGadgetsTab ? 'primary' : 'glass'}
                  size="sm"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={openNewGadgetModal}
                >
                  Add Gaming Gadget
                </Button>
                {!isGadgetsTab && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() =>
                    setEditingGame({
                      id: `game-${Date.now()}`,
                      slug: `new-game-${Date.now()}`,
                      name: 'New Game Title',
                      name_bn: 'New Game',
                      category: 'custom',
                      category_name: 'Custom',
                      badge: 'HOT',
                      badge_color: '#e11d48',
                      poster: '/banner.webp',
                      icon: '🎮',
                      product_type: 'in_game_id',
                      delivery_time: '1-10 Mins',
                      trust_tag: '100% Secure',
                      description: 'Instant game top-up with zero password required.',
                      active: true,
                      rules: ['Provide correct Player ID/UID'],
                      custom_fields: [
                        { id: 'player_id', type: 'text', label: 'Player ID', label_bn: 'Player ID', required: true },
                        { id: 'whatsapp', type: 'tel', label: 'WhatsApp Number (Optional)', label_bn: 'WhatsApp (ঐচ্ছিক)', required: false }
                      ],
                      packages: []
                    })
                  }
                >
                  Add New Game
                </Button>
                )}
              </div>
            </div>

            {catalogItems.length === 0 ? (
              <Card variant="glass" className="p-8 text-center space-y-3">
                <p className="text-sm font-bold text-[#0F172A]">
                  {isGadgetsTab ? 'No gaming gadgets added yet.' : 'No games found in catalog.'}
                </p>
                {isGadgetsTab && (
                  <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />} onClick={openNewGadgetModal}>
                    Add First Gaming Gadget
                  </Button>
                )}
              </Card>
            ) : (
            <div className="grid grid-cols-1 gap-4">
              {paginateItems(catalogItems, gamesPage, 10).map(game => {
                const firstPkg = (game.packages || [])[0];
                const isInStock = (game.packages || []).some(p => p.stock !== false);
                const totalQty = (game.packages || []).reduce(
                  (sum, p) => (typeof p.stockQty === 'number' ? sum + p.stockQty : sum),
                  0
                );
                const hasTrackedQty = (game.packages || []).some(p => typeof p.stockQty === 'number');
                return (
                <Card
                  key={game.id}
                  variant="glass"
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={game.poster}
                      alt={game.name}
                      className="w-16 h-12 rounded-xl object-cover border border-white/10"
                      onError={(e: any) => (e.target.src = '/banner.webp')}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-white [html.light-theme_&]:text-slate-900">{game.name}</span>
                        <Badge color={game.badge_color}>{game.badge}</Badge>
                        <button
                          type="button"
                          onClick={() => {
                            if (!game.packages || game.packages.length === 0) return;
                            const nextStock = !isInStock;
                            const updated = {
                              ...game,
                              packages: game.packages.map(p => ({ ...p, stock: nextStock })),
                            };
                            handleSaveGame(updated);
                          }}
                          className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold border cursor-pointer transition-colors ${
                            isInStock
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-rose-50 hover:text-rose-700'
                              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-emerald-50 hover:text-emerald-700'
                          }`}
                          title="Click to toggle In Stock / Out of Stock"
                        >
                          {isInStock ? 'In Stock' : 'Out of Stock'}
                        </button>
                        {hasTrackedQty && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[#0F172A] font-extrabold">
                            Qty: {totalQty}
                          </span>
                        )}
                        {game.active === false && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-bold">Inactive</span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-600 mt-0.5">
                        Category: {game.category_name} | {firstPkg?.price ? `Price: ${formatCurrency(firstPkg.price)} | ` : ''}Options: {game.packages.length} | Delivery: {game.delivery_time}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Button variant="glass" size="sm" icon={<Edit2 className="w-3.5 h-3.5" />} onClick={() => setEditingGame({ ...game })}>
                      Edit
                    </Button>
                    <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => handleDeleteGame(game.id)} />
                  </div>
                </Card>
                );
              })}
            </div>
            )}

            <Pagination
              currentPage={gamesPage}
              totalItems={catalogItems.length}
              pageSize={10}
              onPageChange={setGamesPage}
              itemLabel={isGadgetsTab ? 'gadgets' : 'games'}
            />

            {/* Product / Game Modal */}
            <Modal
              isOpen={Boolean(editingGame)}
              onClose={() => setEditingGame(null)}
              title={editingGame?.product_type === 'physical_gadget' ? 'Product Details & Pricing' : 'Game Details'}
            >
              {editingGame && (
                <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label={editingGame.product_type === 'physical_gadget' ? 'Product Name *' : 'Game Title *'}
                      value={editingGame.name}
                      onChange={e => setEditingGame({ ...editingGame, name: e.target.value })}
                    />
                    <Input
                      label="Bengali Title (Optional)"
                      value={editingGame.name_bn || ''}
                      onChange={e => setEditingGame({ ...editingGame, name_bn: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="URL Slug (lowercase-hyphenated) *"
                      value={editingGame.slug}
                      onChange={e => setEditingGame({ ...editingGame, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                    />
                    <Input
                      label="Category / Brand Name *"
                      value={editingGame.category_name || ''}
                      onChange={e => setEditingGame({ ...editingGame, category_name: e.target.value })}
                      placeholder="e.g. eFootball, PUBG Mobile, Roblox"
                    />
                  </div>
                  <ImageUploader
                    label="Main Product / Game Photo (ImgBB Upload)"
                    value={editingGame.poster}
                    onChange={url => setEditingGame({ ...editingGame, poster: url })}
                    aspect="aspect-square max-w-[200px]"
                    hint="Primary square photo for product card & gallery #1"
                  />
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <MultiImageUploader
                      images={editingGame.gallery || []}
                      onChange={gallery => setEditingGame({ ...editingGame, gallery })}
                      label="Additional Product Photos (Scrollable Gallery)"
                      hint="Upload multiple photos at once — customers can scroll through all of them on the product page"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <Input
                      label="Badge Label"
                      value={editingGame.badge}
                      onChange={e => setEditingGame({ ...editingGame, badge: e.target.value })}
                    />
                    <Input
                      label="Delivery Window"
                      value={editingGame.delivery_time}
                      onChange={e => setEditingGame({ ...editingGame, delivery_time: e.target.value })}
                    />
                    <div>
                      <label className="block text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800 mb-1.5">Product Type</label>
                      <select
                        value={editingGame.product_type}
                        onChange={e => setEditingGame({ ...editingGame, product_type: e.target.value as 'in_game_id' | 'login_purchase' | 'physical_gadget' })}
                        className="w-full px-3 py-2 rounded-xl bg-white/10 [html.light-theme_&]:bg-black/5 border border-white/15 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
                      >
                        <option value="in_game_id" className="bg-black text-white">Digital Top-Up (Player ID)</option>
                        <option value="login_purchase" className="bg-black text-white">Digital Top-Up (Account Login)</option>
                        <option value="physical_gadget" className="bg-black text-white">Physical Gaming Gadget</option>
                      </select>
                    </div>
                  </div>

                  {editingGame.product_type === 'physical_gadget' && (() => {
                    const primaryPkg = (editingGame.packages && editingGame.packages[0]) || {
                      id: `pkg-${Date.now()}`,
                      name: 'Standard',
                      price: 0,
                      stock: true,
                    };
                    const updatePrimaryPkg = (patch: Partial<PackageItem>) => {
                      const nextFirst = { ...primaryPkg, ...patch };
                      const rest = (editingGame.packages || []).slice(1);
                      setEditingGame({ ...editingGame, packages: [nextFirst, ...rest] });
                    };
                    return (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="text-xs font-black text-[#0F172A] flex items-center justify-between">
                        <span>Pricing &amp; Stock</span>
                        <span className="text-[10px] font-bold text-[#E11D48]">Required for Checkout</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                          label="Selling Price (৳ BDT) *"
                          type="number"
                          min={1}
                          value={primaryPkg.price || ''}
                          onChange={e => updatePrimaryPkg({ price: Number(e.target.value) || 0 })}
                          placeholder="e.g. 1490"
                          required
                        />
                        <Input
                          label="Regular / Old Price (৳ Optional)"
                          type="number"
                          min={0}
                          value={primaryPkg.originalPrice || ''}
                          onChange={e => updatePrimaryPkg({ originalPrice: Number(e.target.value) || undefined })}
                          placeholder="e.g. 1990 (shows % OFF)"
                        />
                        <Input
                          label="Variant / Option Label"
                          value={primaryPkg.name}
                          onChange={e => updatePrimaryPkg({ name: e.target.value })}
                          placeholder="e.g. Standard / Black"
                        />
                        <div>
                          <label className="block text-xs font-extrabold text-[#0F172A] mb-1.5">Stock Availability</label>
                          <select
                            value={primaryPkg.stock === false ? 'out' : 'in'}
                            onChange={e => updatePrimaryPkg({ stock: e.target.value === 'in' })}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-[#0F172A] font-bold"
                          >
                            <option value="in">In Stock (Available)</option>
                            <option value="out">Out of Stock</option>
                          </select>
                        </div>
                        <Input
                          label="Stock Quantity (Admin Only)"
                          type="number"
                          min={0}
                          value={primaryPkg.stockQty === undefined || primaryPkg.stockQty === null ? '' : primaryPkg.stockQty}
                          onChange={e => {
                            const raw = e.target.value;
                            if (raw === '') {
                              updatePrimaryPkg({ stockQty: undefined });
                            } else {
                              const qty = Math.max(0, Math.floor(Number(raw) || 0));
                              updatePrimaryPkg({ stockQty: qty, stock: qty > 0 });
                            }
                          }}
                          placeholder="e.g. 25 (hidden from users)"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                        <Input
                          label="Brand (e.g. Razer, Aula, Piva)"
                          value={editingGame.brand || ''}
                          onChange={e => setEditingGame({ ...editingGame, brand: e.target.value })}
                        />
                        <Input
                          label="Warranty (e.g. 6 Months Official)"
                          value={editingGame.warranty || ''}
                          onChange={e => setEditingGame({ ...editingGame, warranty: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800 mb-1">
                          Technical Specs (one per line as Label: Value)
                        </label>
                        <textarea
                          rows={3}
                          value={(editingGame.specs || []).map(s => `${s.label}: ${s.value}`).join('\n')}
                          onChange={e => {
                            const specs = e.target.value
                              .split('\n')
                              .map(line => {
                                const idx = line.indexOf(':');
                                if (idx === -1) return null;
                                return {
                                  label: line.slice(0, idx).trim(),
                                  value: line.slice(idx + 1).trim(),
                                };
                              })
                              .filter((x): x is { label: string; value: string } => Boolean(x && x.label && x.value));
                            setEditingGame({ ...editingGame, specs });
                          }}
                          placeholder={'Sensor: PixArt PAW3395\nPolling Rate: 4000Hz\nWeight: 54g'}
                          className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white [html.light-theme_&]:text-slate-900 [html.light-theme_&]:bg-white focus:outline-none focus:border-rose-500 font-mono"
                        />
                      </div>
                    </div>
                    );
                  })()}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="block text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800">
                        Product Details / Description (Rich Text)
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const cur = editingGame.description || '';
                            setEditingGame({ ...editingGame, description: `${cur}${cur && !cur.endsWith('\n') ? ' ' : ''}**Bold Text**` });
                          }}
                          className="px-2 py-0.5 rounded bg-white/10 [html.light-theme_&]:bg-slate-200 text-[11px] font-black text-white [html.light-theme_&]:text-slate-900 hover:bg-rose-600 hover:text-white cursor-pointer"
                          title="Insert Bold (**text**)"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const cur = editingGame.description || '';
                            setEditingGame({ ...editingGame, description: `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}- List item` });
                          }}
                          className="px-2 py-0.5 rounded bg-white/10 [html.light-theme_&]:bg-slate-200 text-[11px] font-bold text-white [html.light-theme_&]:text-slate-900 hover:bg-rose-600 hover:text-white cursor-pointer"
                          title="Insert Bullet List (- item)"
                        >
                          • List
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const cur = editingGame.description || '';
                            setEditingGame({ ...editingGame, description: `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}## Section Heading\n` });
                          }}
                          className="px-2 py-0.5 rounded bg-white/10 [html.light-theme_&]:bg-slate-200 text-[11px] font-bold text-white [html.light-theme_&]:text-slate-900 hover:bg-rose-600 hover:text-white cursor-pointer"
                          title="Insert Heading (## Heading)"
                        >
                          H2
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={4}
                      value={editingGame.description || ''}
                      onChange={e => setEditingGame({ ...editingGame, description: e.target.value })}
                      placeholder={'## Highlights\n- **Feature:** Ultra fast response\n- **Warranty:** 7 Days Official'}
                      className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white [html.light-theme_&]:text-slate-900 [html.light-theme_&]:bg-white focus:outline-none focus:border-rose-500 font-mono"
                    />
                    <p className="text-[10px] text-gray-400 [html.light-theme_&]:text-slate-600">
                      Supports **bold**, bullet lines starting with &quot;- &quot;, and &quot;## Heading&quot;.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold text-white [html.light-theme_&]:text-slate-900 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={editingGame.active !== false}
                      onChange={e => setEditingGame({ ...editingGame, active: e.target.checked })}
                      className="rounded accent-rose-600"
                    />
                    <span>Active & Visible in Storefront</span>
                  </label>
                  <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingGame(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handleSaveGame(editingGame)}>
                      {editingGame.product_type === 'physical_gadget' ? 'Save Gadget' : 'Save Game'}
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
          );
        })()}

        {/* PACKAGES TAB */}
        {activeTab === 'packages' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Packages & Prices Management</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Select game to add, edit pricing, or toggle stock availability</p>
              </div>

              <select
                value={selectedGameId}
                onChange={e => { setSelectedGameId(e.target.value); setPackagesPage(1); }}
                className="px-3 py-2 rounded-xl bg-white/10 [html.light-theme_&]:bg-black/5 border border-white/15 [html.light-theme_&]:border-black/15 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
              >
                {storeData.games.map(g => (
                  <option key={g.id} value={g.id} className="bg-black text-white">
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const game = storeData.games.find(g => g.id === selectedGameId);
              if (!game) return null;

              return (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600 font-bold">
                      {game.packages.length} Packages configured for {game.name}
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() =>
                        setEditingPackage({
                          gameId: game.id,
                          pkg: {
                            id: `pkg-${Date.now()}`,
                            name: 'New Package',
                            price: 100,
                            stock: true,
                            icon: '🪙'
                          }
                        })
                      }
                    >
                      Add Package
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {paginateItems(game.packages, packagesPage, 10).map(pkg => (
                      <Card
                        key={pkg.id}
                        variant="glass"
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white [html.light-theme_&]:text-slate-900 flex items-center gap-1.5">
                            <span>{pkg.icon || '🪙'}</span> {pkg.name}
                          </div>
                          <div className="text-sm font-extrabold text-emerald-400 mt-0.5">
                            {formatCurrency(pkg.price)}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <button
                              type="button"
                              onClick={() => handleSavePackage(game.id, { ...pkg, stock: !pkg.stock })}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer ${
                                pkg.stock
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-rose-50 hover:text-rose-700'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-emerald-50 hover:text-emerald-700'
                              }`}
                            >
                              {pkg.stock ? 'In Stock (Toggle)' : 'Out of Stock'}
                            </button>
                            {typeof pkg.stockQty === 'number' && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[#0F172A]">
                                Qty: {pkg.stockQty}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" icon={<Edit2 className="w-3.5 h-3.5" />} onClick={() => setEditingPackage({ gameId: game.id, pkg: { ...pkg } })} />
                          <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => handleDeletePackage(game.id, pkg.id)} />
                        </div>
                      </Card>
                    ))}
                  </div>

                  <Pagination
                    currentPage={packagesPage}
                    totalItems={game.packages.length}
                    pageSize={10}
                    onPageChange={setPackagesPage}
                    itemLabel="packages"
                  />
                </div>
              );
            })()}

            {/* Package Edit Modal with Full Fields */}
            <Modal isOpen={Boolean(editingPackage)} onClose={() => setEditingPackage(null)} title="Edit Package">
              {editingPackage && (
                <div className="space-y-3">
                  <Input
                    label="Package Title *"
                    value={editingPackage.pkg.name}
                    onChange={e =>
                      setEditingPackage({
                        ...editingPackage,
                        pkg: { ...editingPackage.pkg, name: e.target.value }
                      })
                    }
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Price (BDT) *"
                      type="number"
                      value={editingPackage.pkg.price === 0 || editingPackage.pkg.price === null ? '' : editingPackage.pkg.price}
                      placeholder="0"
                      onChange={e =>
                        setEditingPackage({
                          ...editingPackage,
                          pkg: { ...editingPackage.pkg, price: e.target.value === '' ? 0 : Number(e.target.value) }
                        })
                      }
                    />
                    <Input
                      label="Original Price / MRP (Optional)"
                      type="number"
                      value={!editingPackage.pkg.originalPrice ? '' : editingPackage.pkg.originalPrice}
                      placeholder="Optional"
                      onChange={e =>
                        setEditingPackage({
                          ...editingPackage,
                          pkg: { ...editingPackage.pkg, originalPrice: e.target.value === '' ? undefined : Number(e.target.value) }
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Icon Emoji"
                      value={editingPackage.pkg.icon || '🪙'}
                      onChange={e =>
                        setEditingPackage({
                          ...editingPackage,
                          pkg: { ...editingPackage.pkg, icon: e.target.value }
                        })
                      }
                    />
                    <Input
                      label="Badge (Optional)"
                      value={editingPackage.pkg.badge || ''}
                      placeholder="e.g. BEST VALUE"
                      onChange={e =>
                        setEditingPackage({
                          ...editingPackage,
                          pkg: { ...editingPackage.pkg, badge: e.target.value }
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-white [html.light-theme_&]:text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingPackage.pkg.stock !== false}
                        onChange={e =>
                          setEditingPackage({
                            ...editingPackage,
                            pkg: { ...editingPackage.pkg, stock: e.target.checked }
                          })
                        }
                        className="rounded accent-emerald-600"
                      />
                      <span>In Stock (Available for Purchase)</span>
                    </label>
                    <Input
                      label="Stock Quantity (Admin Only)"
                      type="number"
                      min={0}
                      value={editingPackage.pkg.stockQty === undefined || editingPackage.pkg.stockQty === null ? '' : editingPackage.pkg.stockQty}
                      placeholder="Unlimited if empty"
                      onChange={e => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setEditingPackage({
                            ...editingPackage,
                            pkg: { ...editingPackage.pkg, stockQty: undefined }
                          });
                        } else {
                          const qty = Math.max(0, Math.floor(Number(raw) || 0));
                          setEditingPackage({
                            ...editingPackage,
                            pkg: { ...editingPackage.pkg, stockQty: qty, stock: qty > 0 }
                          });
                        }
                      }}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingPackage(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handleSavePackage(editingPackage.gameId, editingPackage.pkg)}>
                      Save Package
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
        )}

        {/* COUPONS TAB */}
        {activeTab === 'coupons' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Discount Coupons & Vouchers</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Create promo codes, set instant discounts, and toggle voucher active status</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-4 h-4" />}
                onClick={() =>
                  setEditingCoupon({
                    id: `cpn-${Date.now()}`,
                    code: 'DISCOUNT',
                    discount: 25,
                    minSpend: 200,
                    description: 'Get instant BDT 25 discount on orders over BDT 200',
                    colorClass: 'coupon-red',
                    active: true
                  })
                }
              >
                Add New Coupon
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginateItems(storeData.coupons, couponsPage, 10).map(coupon => (
                <Card
                  key={coupon.id}
                  variant="glass"
                  className="p-4 flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-mono font-black text-white [html.light-theme_&]:text-slate-900 bg-white/10 [html.light-theme_&]:bg-black/10 px-2 py-0.5 rounded-md">
                        {coupon.code}
                      </span>
                      <span className="text-xs font-extrabold text-emerald-700">{formatCurrency(coupon.discount)} OFF</span>
                    </div>
                    <p className="text-xs text-[#334155] mt-2">{coupon.description}</p>
                    <div className="text-[10px] text-[#475569] font-semibold mt-1">Min Spend: {formatCurrency(coupon.minSpend)}</div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSaveCoupon({ ...coupon, active: !coupon.active })}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer ${
                        coupon.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-[#475569] border border-slate-200'
                      }`}
                    >
                      {coupon.active ? 'Active' : 'Inactive'}
                    </button>

                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" icon={<Edit2 className="w-3.5 h-3.5" />} onClick={() => setEditingCoupon({ ...coupon })} />
                      <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => handleDeleteCoupon(coupon.id)} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <Pagination
              currentPage={couponsPage}
              totalItems={storeData.coupons.length}
              pageSize={10}
              onPageChange={setCouponsPage}
              itemLabel="coupons"
            />

            {/* Coupon Edit Modal with Fixed Number Inputs */}
            <Modal isOpen={Boolean(editingCoupon)} onClose={() => setEditingCoupon(null)} title="Edit Coupon">
              {editingCoupon && (
                <div className="space-y-3">
                  <Input
                    label="Coupon Code (UPPERCASE) *"
                    value={editingCoupon.code}
                    onChange={e => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                    className="uppercase font-mono"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Discount Amount (BDT) *"
                      type="number"
                      value={editingCoupon.discount === 0 ? '' : editingCoupon.discount}
                      placeholder="0"
                      onChange={e => setEditingCoupon({ ...editingCoupon, discount: e.target.value === '' ? 0 : Number(e.target.value) })}
                    />
                    <Input
                      label="Minimum Spend (BDT)"
                      type="number"
                      value={editingCoupon.minSpend === 0 ? '' : editingCoupon.minSpend}
                      placeholder="0"
                      onChange={e => setEditingCoupon({ ...editingCoupon, minSpend: e.target.value === '' ? 0 : Number(e.target.value) })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Max Usage Limit"
                      type="number"
                      value={!editingCoupon.maxUsage ? '' : editingCoupon.maxUsage}
                      placeholder="1000"
                      onChange={e => setEditingCoupon({ ...editingCoupon, maxUsage: e.target.value === '' ? undefined : Number(e.target.value) })}
                    />
                    <Input
                      label="Expiry Date (Optional)"
                      type="date"
                      value={editingCoupon.expiryDate || ''}
                      onChange={e => setEditingCoupon({ ...editingCoupon, expiryDate: e.target.value })}
                    />
                  </div>
                  <Input
                    label="Description / Voucher Terms"
                    value={editingCoupon.description}
                    onChange={e => setEditingCoupon({ ...editingCoupon, description: e.target.value })}
                  />
                  <label className="flex items-center gap-2 text-xs font-bold text-white [html.light-theme_&]:text-slate-900 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={editingCoupon.active !== false}
                      onChange={e => setEditingCoupon({ ...editingCoupon, active: e.target.checked })}
                      className="rounded accent-emerald-600"
                    />
                    <span>Active & Redeemable by Customers</span>
                  </label>
                  <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingCoupon(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handleSaveCoupon(editingCoupon)}>
                      Save Coupon
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (() => {
          const filteredOrders = storeData.orders.filter(o => {
            const q = orderSearch.toLowerCase();
            const customVals = Object.values(o.customData || {}).map(v => String(v).toLowerCase());
            const matchSearch =
              !q ||
              o.id.toLowerCase().includes(q) ||
              (o.gameName || '').toLowerCase().includes(q) ||
              (o.senderLastDigits || '').toLowerCase().includes(q) ||
              customVals.some(val => val.includes(q));
            const matchFilter = orderFilter === 'all' || o.status === orderFilter;
            const isPhysical = o.orderType === 'physical' || Boolean(o.shippingAddress);
            const matchType =
              orderTypeFilter === 'all' ||
              (orderTypeFilter === 'physical' && isPhysical) ||
              (orderTypeFilter === 'digital' && !isPhysical);
            return matchSearch && matchFilter && matchType;
          });
          const paginatedOrders = paginateItems(filteredOrders, ordersPage, 10);

          return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Live Orders Hub &amp; Delivery</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Review player details, payment last 4 digits, export CSV/PDF, and update order statuses</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchStoreData(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white [html.light-theme_&]:text-slate-800 [html.light-theme_&]:bg-black/5 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Refresh Live Orders"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportOrdersCSV(filteredOrders)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs text-emerald-300 [html.light-theme_&]:text-emerald-700 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Export Filtered Orders to CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadAdminOrdersPdf(
                      filteredOrders,
                      storeData.settings,
                      orderFilter === 'all' ? 'All Orders' : orderFilter
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs text-white font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-rose-900/30"
                  title="Download Branded Orders PDF Report"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <input
                  type="text"
                  placeholder="Search Order ID, UID, phone, digits..."
                  value={orderSearch}
                  onChange={e => { setOrderSearch(e.target.value); setOrdersPage(1); }}
                  className="w-full sm:w-52 px-3 py-1.5 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 placeholder:text-gray-500 focus:outline-none focus:border-rose-500"
                />
                <select
                  value={orderTypeFilter}
                  onChange={e => { setOrderTypeFilter(e.target.value as any); setOrdersPage(1); }}
                  className="w-full sm:w-auto px-3 py-1.5 rounded-xl bg-white/[0.08] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
                >
                  <option value="all" className="bg-black text-white">All Types</option>
                  <option value="digital" className="bg-black text-white">Digital Top-Ups</option>
                  <option value="physical" className="bg-black text-white">Physical Gadgets</option>
                </select>
                <select
                  value={orderFilter}
                  onChange={e => { setOrderFilter(e.target.value); setOrdersPage(1); }}
                  className="w-full sm:w-auto px-3 py-1.5 rounded-xl bg-white/[0.08] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
                >
                  <option value="all" className="bg-black text-white">All Statuses</option>
                  <option value="Pending" className="bg-black text-white">Pending ⏳</option>
                  <option value="Processing" className="bg-black text-white">Processing ⚙️</option>
                  <option value="Packed" className="bg-black text-white">Packed 📦</option>
                  <option value="Shipped" className="bg-black text-white">Shipped 🚚</option>
                  <option value="Delivered" className="bg-black text-white">Delivered 🚀</option>
                  <option value="Completed" className="bg-black text-white">Completed ✅</option>
                  <option value="Failed" className="bg-black text-white">Failed ⚠️</option>
                  <option value="Refunded" className="bg-black text-white">Refunded 💳</option>
                  <option value="Cancelled" className="bg-black text-white">Cancelled ❌</option>
                </select>
              </div>
            </div>

                  <div className="space-y-3">
                    {(() => {
                      const activeOrderCutoff = Date.now() - 5 * 60 * 1000;
                      const liveUserIds = new Set(
                        (storeData.visitors || [])
                          .filter(v => v.timestamp >= activeOrderCutoff && v.userId)
                          .map(v => v.userId as string)
                      );
                      const userMap = new Map(
                        (storeData.users || []).map(u => [u.id, u])
                      );
                      return paginatedOrders.map(order => {
                        const matchedUser = order.userId ? userMap.get(order.userId) : undefined;
                        const customerDisplayName =
                          order.shippingAddress?.fullName ||
                          order.customData?.customer_name ||
                          matchedUser?.name ||
                          matchedUser?.email ||
                          'Guest';
                        const customerDisplayPhone =
                          order.shippingAddress?.phone ||
                          order.customData?.customer_phone ||
                          order.customData?.whatsapp ||
                          matchedUser?.phone ||
                          '';
                        const isCustomerLive = Boolean(order.userId && liveUserIds.has(order.userId));
                        return (
                  <Card key={order.id} variant="glass" className="p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-black text-white [html.light-theme_&]:text-slate-900 bg-white/10 [html.light-theme_&]:bg-black/10 px-2 py-0.5 rounded-md">
                          {order.id}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 border border-slate-200 text-[#0F172A]">
                          👤 {customerDisplayName}
                        </span>
                        {customerDisplayPhone && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-100 border border-slate-200 text-[#1E293B]">
                            📞 {customerDisplayPhone}
                          </span>
                        )}
                        {isCustomerLive && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                            </span>
                            Live
                          </span>
                        )}
                        <span className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700">• {order.gameName}</span>
                        <span className="text-xs font-extrabold text-emerald-400">{formatCurrency(order.totalAmount)}</span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] text-gray-400 [html.light-theme_&]:text-slate-600 font-bold">Status:</span>
                        <select
                          value={order.status}
                          disabled={order.status === 'Completed'}
                          onChange={e => handleUpdateOrderStatus(order.id, e.target.value as any)}
                          title={order.status === 'Completed' ? 'Completed orders are locked' : 'Change order status'}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            order.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-not-allowed opacity-90'
                              : order.status === 'Delivered'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer'
                              : order.status === 'Pending'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 cursor-pointer'
                              : order.status === 'Processing' || order.status === 'Packed' || order.status === 'Shipped'
                              ? 'bg-sky-50 text-sky-700 border-sky-200 cursor-pointer'
                              : 'bg-slate-100 text-[#0F172A] border-slate-200 cursor-pointer'
                          }`}
                        >
                          <option value="Pending" className="bg-white text-[#0F172A]">Pending ⏳</option>
                          <option value="Processing" className="bg-white text-[#0F172A]">Processing ⚙️</option>
                          <option value="Packed" className="bg-white text-[#0F172A]">Packed 📦</option>
                          <option value="Shipped" className="bg-white text-[#0F172A]">Shipped 🚚</option>
                          <option value="Delivered" className="bg-white text-[#0F172A]">Delivered 🚀</option>
                          <option value="Completed" className="bg-white text-[#0F172A]">Completed ✅ {order.status === 'Completed' ? '(Locked)' : ''}</option>
                          <option value="Failed" className="bg-white text-[#0F172A]">Failed ⚠️</option>
                          <option value="Refunded" className="bg-white text-[#0F172A]">Refunded 💳</option>
                          <option value="Cancelled" className="bg-white text-[#0F172A]">Cancelled ❌</option>
                        </select>
                        <Button
                          variant="glass"
                          size="sm"
                          icon={<FileDown className="w-3.5 h-3.5 text-rose-400" />}
                          onClick={() => downloadOrderInvoicePdf(order, storeData.settings)}
                          title="Download Order Invoice PDF"
                        >
                          PDF
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Edit2 className="w-3.5 h-3.5" />}
                          onClick={() =>
                            setEditingOrderNote({
                              orderId: order.id,
                              status: order.status,
                              note: order.adminNotes || '',
                              courierName: order.courierName || '',
                              trackingCode: order.trackingCode || '',
                            })
                          }
                          title="Add/Edit Admin Note & Courier"
                        >
                          Note
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => handleDeleteOrder(order.id)}
                          title="Delete Order"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-gray-300 [html.light-theme_&]:text-slate-700">
                      <div>
                        <span className="text-gray-400 [html.light-theme_&]:text-slate-500">Packages:</span>{' '}
                        <strong>{order.packages.map(p => p.name).join(', ')}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 [html.light-theme_&]:text-slate-500">Payment:</span>{' '}
                        <strong>{order.paymentMethod} (Last 4 Digits: {order.senderLastDigits})</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 [html.light-theme_&]:text-slate-500">Timestamp:</span> {order.date}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-black/40 [html.light-theme_&]:bg-slate-100 border border-white/5 [html.light-theme_&]:border-black/10 text-xs flex flex-wrap items-center gap-4 text-gray-300 [html.light-theme_&]:text-slate-800">
                      {Object.entries(order.customData || {}).map(([k, v]) => {
                        const isWhatsapp = k.toLowerCase() === 'whatsapp' || k.toLowerCase() === 'phone';
                        const digits = String(v || '').replace(/\D/g, '');
                        const waDigits = digits.startsWith('01') ? `88${digits}` : digits;
                        return (
                          <div key={k} className="flex items-center gap-1.5">
                            <span className="text-gray-400 [html.light-theme_&]:text-slate-500 capitalize">{k.replace('_', ' ')}:</span>
                            {isWhatsapp && waDigits.length >= 11 ? (
                              <a
                                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(`Hello! Regarding your Sonic's E-Shop order #${order.id}`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-emerald-300 [html.light-theme_&]:text-emerald-700 font-mono font-bold transition-colors"
                                title="Click to talk/message customer on WhatsApp"
                              >
                                <MessageSquare className="w-3 h-3 text-[#25D366]" />
                                <span>{v}</span>
                              </a>
                            ) : (
                              <span className="font-mono text-white [html.light-theme_&]:text-slate-900 font-bold">{v}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {order.adminNotes && (
                      <div className="text-[11px] text-amber-300 [html.light-theme_&]:text-amber-700 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-xl">
                        <strong>Admin Note:</strong> {order.adminNotes}
                      </div>
                    )}
                  </Card>
                        );
                      });
                    })()}
                  </div>
                  <Pagination
                    currentPage={ordersPage}
                    totalItems={filteredOrders.length}
                    pageSize={10}
                    onPageChange={setOrdersPage}
                    itemLabel="orders"
                  />

            {/* Order Note & Courier Modal */}
            <Modal isOpen={Boolean(editingOrderNote)} onClose={() => setEditingOrderNote(null)} title="Update Order Note &amp; Courier Tracking">
              {editingOrderNote && (
                <div className="space-y-3">
                  <div className="text-xs text-gray-400">
                    Order ID: <strong className="text-white [html.light-theme_&]:text-slate-900 font-mono">{editingOrderNote.orderId}</strong>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Input
                      label="Courier (Pathao / Steadfast / RedX)"
                      value={editingOrderNote.courierName || ''}
                      onChange={e => setEditingOrderNote({ ...editingOrderNote, courierName: e.target.value })}
                      placeholder="e.g. Steadfast"
                    />
                    <Input
                      label="Tracking / Consignment ID"
                      value={editingOrderNote.trackingCode || ''}
                      onChange={e => setEditingOrderNote({ ...editingOrderNote, trackingCode: e.target.value })}
                      placeholder="e.g. SF-928371"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={editingOrderNote.note}
                    onChange={e => setEditingOrderNote({ ...editingOrderNote, note: e.target.value })}
                    placeholder="Enter internal admin note or customer delivery info..."
                    className="w-full p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white [html.light-theme_&]:text-slate-900 [html.light-theme_&]:bg-black/5 focus:outline-none focus:border-rose-500"
                  />
                  <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingOrderNote(null)}>Cancel</Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        handleUpdateOrderStatus(
                          editingOrderNote.orderId,
                          editingOrderNote.status,
                          editingOrderNote.note,
                          editingOrderNote.courierName,
                          editingOrderNote.trackingCode
                        )
                      }
                    >
                      Save Details
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
          );
        })()}

        {/* USERS & ROLES TAB */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">User &amp; Access Management</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Create accounts, assign Admin/Staff/User roles, and manage account status</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search users or roles..."
                    value={userSearch}
                    onChange={e => { setUserSearch(e.target.value); setUsersPage(1); }}
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 placeholder:text-gray-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() =>
                    setCreatingUser({
                      name: '',
                      email: '',
                      phone: '',
                      password: '',
                      role: 'user',
                    })
                  }
                >
                  Add User / Staff
                </Button>
              </div>
            </div>

            {/* Quick KPI Stats for Users */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card variant="glass" className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600 font-bold">Total Registered Users</div>
                  <div className="text-2xl font-black text-white [html.light-theme_&]:text-slate-900 mt-1">{(storeData.users || []).length}</div>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Users className="w-5 h-5" />
                </div>
              </Card>
              <Card variant="glass" className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600 font-bold">Admins & Staff</div>
                  <div className="text-2xl font-black text-white [html.light-theme_&]:text-slate-900 mt-1">
                    {(storeData.users || []).filter(u => ['super_admin', 'admin', 'staff'].includes(u.role)).length}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <Crown className="w-5 h-5" />
                </div>
              </Card>
              <Card variant="glass" className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600 font-bold">Standard Gamers</div>
                  <div className="text-2xl font-black text-white [html.light-theme_&]:text-slate-900 mt-1">
                    {(storeData.users || []).filter(u => u.role === 'user').length}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <User className="w-5 h-5" />
                </div>
              </Card>
            </div>

            {/* Users Grid */}
            {(() => {
              const filteredUsers = (storeData.users || []).filter(u =>
                !userSearch ||
                u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                (u.email && u.email.toLowerCase().includes(userSearch.toLowerCase())) ||
                (u.phone && u.phone.includes(userSearch)) ||
                u.role.toLowerCase().includes(userSearch.toLowerCase())
              );
              const paginatedUsers = paginateItems(filteredUsers, usersPage, 10);

              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {paginatedUsers.map(targetUser => {
                  const isTargetAdmin = targetUser.role === 'admin' || targetUser.role === 'super_admin';
                  const isStaff = targetUser.role === 'staff';
                  return (
                    <Card
                      key={targetUser.id}
                      variant="glass"
                      className="p-4 flex flex-col justify-between space-y-3 relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black text-white flex-shrink-0 overflow-hidden ${
                            isTargetAdmin
                              ? 'bg-rose-600 shadow-md shadow-rose-950/40'
                              : isStaff
                              ? 'bg-cyan-600 shadow-md shadow-cyan-950/40'
                              : 'bg-white/10 [html.light-theme_&]:bg-black/10 text-white [html.light-theme_&]:text-slate-800'
                          }`}>
                            {targetUser.avatar ? (
                              <img src={targetUser.avatar} alt={targetUser.name} className="w-full h-full object-cover" />
                            ) : isTargetAdmin ? (
                              <Crown className="w-5 h-5 text-white" />
                            ) : (
                              targetUser.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-white [html.light-theme_&]:text-slate-900 text-sm truncate">
                              {targetUser.name}
                            </h4>
                            <p className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500 truncate">
                              {targetUser.email || targetUser.phone || 'No email/phone'}
                            </p>
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 flex-shrink-0 ${
                          isTargetAdmin
                            ? 'bg-rose-600/20 text-rose-400 [html.light-theme_&]:text-rose-600 border border-rose-500/40'
                            : isStaff
                            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                            : 'bg-white/10 [html.light-theme_&]:bg-black/5 text-gray-300 [html.light-theme_&]:text-slate-700'
                        }`}>
                          {isTargetAdmin ? <Crown className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
                          {targetUser.role}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10 [html.light-theme_&]:border-black/10 gap-2">
                        <div className="text-gray-400 [html.light-theme_&]:text-slate-600">
                          Status:{' '}
                          <span className={`font-extrabold uppercase text-[10px] px-1.5 py-0.5 rounded ${
                            !targetUser.status || targetUser.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}>
                            {targetUser.status || 'active'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Edit2 className="w-3.5 h-3.5" />}
                            onClick={() => setEditingUser({ ...targetUser })}
                          >
                            Edit
                          </Button>
                          {targetUser.id !== user?.id && (
                            <Button
                              variant="danger"
                              size="sm"
                              icon={<Trash2 className="w-3.5 h-3.5" />}
                              onClick={() => handleDeleteUser(targetUser.id, targetUser.email || targetUser.name)}
                            />
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                    })}
                  </div>
                  <Pagination
                    currentPage={usersPage}
                    totalItems={filteredUsers.length}
                    pageSize={10}
                    onPageChange={setUsersPage}
                    itemLabel="users"
                  />
                </>
              );
            })()}

            {/* Create User Modal */}
            <Modal isOpen={Boolean(creatingUser)} onClose={() => setCreatingUser(null)} title="Add New User / Staff / Admin">
              {creatingUser && (
                <div className="space-y-3">
                  <Input
                    label="Full Name *"
                    value={creatingUser.name}
                    onChange={e => setCreatingUser({ ...creatingUser, name: e.target.value })}
                    placeholder="e.g. Support Staff"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Email Address *"
                      type="email"
                      value={creatingUser.email}
                      onChange={e => setCreatingUser({ ...creatingUser, email: e.target.value })}
                      placeholder="staff@example.com"
                    />
                    <Input
                      label="Phone Number"
                      value={creatingUser.phone}
                      onChange={e => setCreatingUser({ ...creatingUser, phone: e.target.value })}
                      placeholder="017XXXXXXXX"
                    />
                  </div>
                  <Input
                    label="Password (min 6 chars) *"
                    type="password"
                    value={creatingUser.password}
                    onChange={e => setCreatingUser({ ...creatingUser, password: e.target.value })}
                    placeholder="••••••"
                  />
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800">Assign Role *</label>
                    <select
                      value={creatingUser.role}
                      onChange={e => setCreatingUser({ ...creatingUser, role: e.target.value as UserProfile['role'] })}
                      className="w-full px-3 py-2 rounded-xl bg-white/5 [html.light-theme_&]:bg-black/5 border border-white/15 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
                    >
                      <option value="user" className="bg-[#0b172a] text-white">Regular Gamer (user)</option>
                      <option value="staff" className="bg-[#0b172a] text-white">Support Staff (staff)</option>
                      <option value="admin" className="bg-[#0b172a] text-white">Administrator (admin)</option>
                      {user?.role === 'super_admin' && (
                        <option value="super_admin" className="bg-[#0b172a] text-white">👑 Super Admin (super_admin)</option>
                      )}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                    <Button variant="ghost" size="sm" onClick={() => setCreatingUser(null)}>Cancel</Button>
                    <Button variant="primary" size="sm" onClick={() => handleCreateUser(creatingUser)}>Create Account</Button>
                  </div>
                </div>
              )}
            </Modal>

            {/* Edit User Modal with All 4 RBAC Roles + Status + Avatar */}
            <Modal isOpen={Boolean(editingUser)} onClose={() => setEditingUser(null)} title="Edit User Profile, Avatar & Role">
              {editingUser && (
                <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
                  <ImageUploader
                    label="User Profile Picture / Avatar"
                    value={editingUser.avatar || ''}
                    onChange={url => setEditingUser({ ...editingUser, avatar: url })}
                    aspect="h-28"
                    hint="Upload avatar photo via ImgBB CDN or enter URL"
                  />

                  <Input
                    label="User Full Name"
                    value={editingUser.name}
                    onChange={e => setEditingUser({ ...editingUser, name: e.target.value })}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Email Address"
                      type="email"
                      value={editingUser.email || ''}
                      onChange={e => setEditingUser({ ...editingUser, email: e.target.value })}
                    />
                    <Input
                      label="Phone Number"
                      value={editingUser.phone || ''}
                      onChange={e => setEditingUser({ ...editingUser, phone: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800">
                        System Role / Privileges *
                      </label>
                      <select
                        value={editingUser.role}
                        onChange={e => setEditingUser({ ...editingUser, role: e.target.value as UserProfile['role'] })}
                        className="w-full px-3 py-2 rounded-xl bg-white/5 [html.light-theme_&]:bg-black/5 border border-white/15 [html.light-theme_&]:border-black/15 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold focus:outline-none focus:border-rose-500"
                      >
                        <option value="user" className="bg-[#0b172a] text-white">Regular Gamer (user)</option>
                        <option value="staff" className="bg-[#0b172a] text-white">Support Staff (staff)</option>
                        <option value="admin" className="bg-[#0b172a] text-white">Administrator (admin)</option>
                        <option value="super_admin" className="bg-[#0b172a] text-white">👑 Super Admin (super_admin)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-800">
                        Account Status
                      </label>
                      <select
                        value={editingUser.status || 'active'}
                        onChange={e => setEditingUser({ ...editingUser, status: e.target.value as 'active' | 'suspended' | 'banned' })}
                        className="w-full px-3 py-2 rounded-xl bg-white/5 [html.light-theme_&]:bg-black/5 border border-white/15 [html.light-theme_&]:border-black/15 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold focus:outline-none focus:border-rose-500"
                      >
                        <option value="active" className="bg-[#0b172a] text-white">🟢 Active</option>
                        <option value="suspended" className="bg-[#0b172a] text-white">🟡 Suspended</option>
                        <option value="banned" className="bg-[#0b172a] text-white">🔴 Banned</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-white/10 [html.light-theme_&]:border-black/10">
                    <Button variant="ghost" size="sm" onClick={() => setEditingUser(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => handleSaveUser(editingUser)}>
                      Save & Update Role
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </div>
        )}

        {/* TRAFFIC & LOCATIONS TAB (Privacy-Safe: No IP Shown) */}
        {activeTab === 'visitors' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Traffic, Locations &amp; Devices</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">
                  Real-time store visitor breakdown by City/Country, Device, OS, Browser, Referrer &amp; Page (Privacy-safe — no raw IPs shown)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchStoreData(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white [html.light-theme_&]:text-slate-800 [html.light-theme_&]:bg-slate-100 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <div className="flex items-center gap-1 bg-white/5 [html.light-theme_&]:bg-slate-100 p-1 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => { setVisitorViewMode('grouped'); setVisitorsPage(1); }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${visitorViewMode === 'grouped' ? 'bg-rose-600 text-white' : 'text-[#334155] hover:text-[#0F172A]'}`}
                  >
                    By Location
                  </button>
                  <button
                    type="button"
                    onClick={() => { setVisitorViewMode('recent'); setVisitorsPage(1); }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${visitorViewMode === 'recent' ? 'bg-rose-600 text-white' : 'text-[#334155] hover:text-[#0F172A]'}`}
                  >
                    All Visits
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Search city, country, device, OS, page..."
                  value={visitorSearch}
                  onChange={e => { setVisitorSearch(e.target.value); setVisitorsPage(1); }}
                  className="w-full sm:w-56 px-3 py-1.5 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 placeholder:text-gray-500 focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            {(() => {
              const allVisits = storeData.visitors || [];
              const nowTs = Date.now();
              const todayStart = nowTs - 24 * 60 * 60 * 1000;
              const activeStart = nowTs - 5 * 60 * 1000;

              const formatLoc = (v: VisitorLogItem) => {
                const parts = [v.city, v.region, v.country].filter(Boolean);
                return parts.length > 0 ? parts.join(', ') : 'Unknown / Local';
              };

              const locationMap = new Map<string, {
                location: string;
                hits: number;
                uniqueVisitors: Set<string>;
                userNames: Set<string>;
                devices: Set<string>;
                browsers: Set<string>;
                lastPath: string;
                lastSeen: string;
                lastTimestamp: number;
              }>();

              for (const v of allVisits) {
                const loc = formatLoc(v);
                const key = v.visitorKey || v.id;
                const devLabel = v.os ? `${v.device} (${v.os})` : v.device;
                const existing = locationMap.get(loc);
                if (!existing) {
                  locationMap.set(loc, {
                    location: loc,
                    hits: 1,
                    uniqueVisitors: new Set([key]),
                    userNames: new Set(v.userName ? [v.userName] : []),
                    devices: new Set([devLabel]),
                    browsers: new Set([v.browser || 'Browser']),
                    lastPath: v.path,
                    lastSeen: v.dateStr,
                    lastTimestamp: v.timestamp,
                  });
                } else {
                  existing.hits += 1;
                  existing.uniqueVisitors.add(key);
                  if (v.userName) existing.userNames.add(v.userName);
                  existing.devices.add(devLabel);
                  if (v.browser) existing.browsers.add(v.browser);
                }
              }

              const uniqueVisitorsCount = new Set(allVisits.map(v => v.visitorKey || v.id)).size;
              const todayUniqueCount = new Set(allVisits.filter(v => v.timestamp >= todayStart).map(v => v.visitorKey || v.id)).size;
              const activeNowCount = new Set(allVisits.filter(v => v.timestamp >= activeStart).map(v => v.visitorKey || v.id)).size;

              const q = visitorSearch.trim().toLowerCase();

              const kpiStrip = (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <Card variant="glass" className="p-4">
                    <div className="text-[11px] text-[#475569] font-bold">Total Unique Visitors</div>
                    <div className="text-2xl font-black text-sky-700 mt-1">{uniqueVisitorsCount}</div>
                  </Card>
                  <Card variant="glass" className="p-4">
                    <div className="text-[11px] text-[#475569] font-bold">Today&apos;s Visitors</div>
                    <div className="text-2xl font-black text-[#0F172A] mt-1">{todayUniqueCount}</div>
                  </Card>
                  <Card variant="glass" className="p-4">
                    <div className="text-[11px] text-[#475569] font-bold">Total Page Views</div>
                    <div className="text-2xl font-black text-[#E11D48] mt-1">{allVisits.length}</div>
                  </Card>
                  <Card variant="glass" className="p-4">
                    <div className="text-[11px] text-[#475569] font-bold">Active (Last 5 Mins)</div>
                    <div className="text-2xl font-black text-emerald-700 mt-1">{activeNowCount}</div>
                  </Card>
                </div>
              );

              if (visitorViewMode === 'grouped') {
                const groupedList = Array.from(locationMap.values()).filter(item =>
                  !q ||
                  item.location.toLowerCase().includes(q) ||
                  Array.from(item.userNames).some(n => n.toLowerCase().includes(q)) ||
                  Array.from(item.devices).some(d => d.toLowerCase().includes(q)) ||
                  Array.from(item.browsers).some(b => b.toLowerCase().includes(q)) ||
                  item.lastPath.toLowerCase().includes(q)
                );
                const paginatedGrouped = paginateItems(groupedList, visitorsPage, 10);

                return (
                  <>
                    {kpiStrip}

                    {groupedList.length === 0 ? (
                      <Card variant="glass" className="p-8 text-center text-xs text-gray-400">
                        No location traffic recorded yet. Once customers browse the store, cities, countries, devices, and pages appear here automatically.
                      </Card>
                    ) : (
                      <div className="space-y-2.5">
                        {paginatedGrouped.map(row => (
                          <Card key={row.location} variant="glass" className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-cyan-500/15 text-cyan-300 [html.light-theme_&]:text-cyan-700 border border-cyan-500/30">
                                  📍 {row.location}
                                </span>
                                {row.lastTimestamp >= activeStart && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <span className="relative flex h-2 w-2">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                    </span>
                                    Live Now
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 [html.light-theme_&]:text-rose-700">
                                  {row.uniqueVisitors.size} {row.uniqueVisitors.size === 1 ? 'visitor' : 'visitors'}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 [html.light-theme_&]:text-emerald-700">
                                  {row.hits} {row.hits === 1 ? 'view' : 'views'}
                                </span>
                                {row.userNames.size > 0 && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 border border-slate-200 text-[#0F172A]">
                                    👤 {Array.from(row.userNames).slice(0, 3).join(', ')}{row.userNames.size > 3 ? ` +${row.userNames.size - 3}` : ''}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-600">
                                Devices: <span className="text-gray-200 [html.light-theme_&]:text-slate-800 font-semibold">{Array.from(row.devices).join(', ')}</span> • Browsers: <span className="text-gray-200 [html.light-theme_&]:text-slate-800">{Array.from(row.browsers).join(', ')}</span> • Last Page: <span className="font-mono text-gray-200 [html.light-theme_&]:text-slate-800">{row.lastPath}</span>
                              </div>
                            </div>
                            <div className="text-[10px] text-gray-400 font-mono flex-shrink-0">
                              Last seen: {row.lastSeen}
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}

                    <Pagination
                      currentPage={visitorsPage}
                      totalItems={groupedList.length}
                      pageSize={10}
                      onPageChange={setVisitorsPage}
                      itemLabel="locations"
                    />
                  </>
                );
              }

              const filteredRecent = allVisits.filter((v: VisitorLogItem) => {
                const loc = formatLoc(v).toLowerCase();
                return (
                  !q ||
                  loc.includes(q) ||
                  (v.userName || '').toLowerCase().includes(q) ||
                  v.device.toLowerCase().includes(q) ||
                  (v.os || '').toLowerCase().includes(q) ||
                  (v.browser || '').toLowerCase().includes(q) ||
                  (v.referrer || '').toLowerCase().includes(q) ||
                  v.path.toLowerCase().includes(q)
                );
              });
              const paginatedRecent = paginateItems(filteredRecent, visitorsPage, 10);

              return (
                <>
                  {kpiStrip}

                  {filteredRecent.length === 0 ? (
                    <Card variant="glass" className="p-8 text-center text-xs text-gray-400">
                      No matching visits recorded yet.
                    </Card>
                  ) : (
                    <div className="space-y-2.5">
                      {paginatedRecent.map((v: VisitorLogItem) => (
                        <Card key={v.id} variant="glass" className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-cyan-500/15 text-cyan-300 [html.light-theme_&]:text-cyan-700 border border-cyan-500/30">
                                📍 {formatLoc(v)}
                              </span>
                              {v.timestamp >= activeStart && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                  </span>
                                  Live
                                </span>
                              )}
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${v.userName ? 'bg-slate-100 border-slate-200 text-[#0F172A]' : 'bg-slate-50 border-slate-200 text-[#475569]'}`}>
                                👤 {v.userName || 'Guest'}
                              </span>
                              <span className="font-mono text-[11px] text-emerald-400 [html.light-theme_&]:text-emerald-700 font-bold">
                                {v.path}
                              </span>
                              {v.referrer && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-gray-300 [html.light-theme_&]:text-slate-700">
                                  via {v.referrer}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-600">
                              {v.device}{v.os ? ` (${v.os})` : ''} • {v.browser || 'Browser'}
                            </div>
                          </div>
                          <div className="text-[10px] text-gray-400 font-mono flex-shrink-0">
                            {v.dateStr}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}

                  <Pagination
                    currentPage={visitorsPage}
                    totalItems={filteredRecent.length}
                    pageSize={10}
                    onPageChange={setVisitorsPage}
                    itemLabel="visits"
                  />
                </>
              );
            })()}
          </div>
        )}

        {/* CUSTOMER REVIEWS MODERATION TAB */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Customer Reviews Moderation</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Approve, hide, or delete submitted customer reviews</p>
              </div>
              <Link
                href="/reviews"
                target="_blank"
                className="px-3 py-1.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-xs font-bold text-rose-400 inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Public /reviews Page</span>
              </Link>
            </div>

            {(() => {
              const allReviews: ReviewItem[] = storeData.reviews || [];
              const paginatedRevs = paginateItems(allReviews, reviewsPage, 10);

              if (allReviews.length === 0) {
                return (
                  <Card variant="glass" className="p-8 text-center text-xs text-gray-400">
                    No customer reviews submitted yet.
                  </Card>
                );
              }

              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {paginatedRevs.map(rev => (
                      <Card key={rev.id} variant="glass" className="p-4 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-rose-600 to-cyan-600 flex items-center justify-center text-white font-black text-xs flex-shrink-0 overflow-hidden border border-white/15">
                                {rev.customerAvatar ? (
                                  <img src={rev.customerAvatar} alt={rev.customerName} className="w-full h-full object-cover" />
                                ) : (
                                  rev.customerName.charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-white [html.light-theme_&]:text-slate-900 truncate">{rev.customerName}</span>
                                  {rev.verifiedPurchase && (
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">Verified</span>
                                  )}
                                </div>
                                <div className="text-[10px] text-gray-400 font-mono mt-0.5 truncate">
                                  {rev.dateStr}{rev.gameName ? ` • ${rev.gameName}` : ''}{rev.orderId ? ` • #${rev.orderId}` : ''}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 text-amber-400 flex-shrink-0">
                              {Array.from({ length: rev.rating }).map((_, i) => (
                                <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-700">&ldquo;{rev.comment}&rdquo;</p>
                          {rev.reviewImage && (
                            <img
                              src={rev.reviewImage}
                              alt={`Review by ${rev.customerName}`}
                              className="w-full h-36 object-cover rounded-xl border border-white/10"
                            />
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch('/api/admin/cms', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'toggle_review', payload: { id: rev.id } }),
                              });
                              const json = await res.json();
                              if (json.success) {
                                showNotice(`Review ${json.approved ? 'approved' : 'hidden'}!`);
                                fetchStoreData(false);
                              }
                            }}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-md cursor-pointer ${
                              rev.approved !== false
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-amber-500/20 text-amber-400'
                            }`}
                          >
                            {rev.approved !== false ? 'Visible' : 'Hidden'}
                          </button>

                          <Button
                            variant="danger"
                            size="sm"
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={async () => {
                              if (!confirm('Delete this review permanently?')) return;
                              const res = await fetch('/api/admin/cms', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'delete_review', payload: { id: rev.id } }),
                              });
                              const json = await res.json();
                              if (json.success) {
                                showNotice('Review deleted!');
                                fetchStoreData(false);
                              }
                            }}
                          />
                        </div>
                      </Card>
                    ))}
                  </div>
                  <Pagination
                    currentPage={reviewsPage}
                    totalItems={allReviews.length}
                    pageSize={10}
                    onPageChange={setReviewsPage}
                    itemLabel="reviews"
                  />
                </>
              );
            })()}
          </div>
        )}

        {/* AUDIT HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white [html.light-theme_&]:text-slate-900">Audit History Trail</h2>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Immutable record of administrative actions, edits, status updates, and deletions</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchStoreData(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white [html.light-theme_&]:text-slate-800 [html.light-theme_&]:bg-slate-100 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Refresh Logs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={exportAuditCSV}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white [html.light-theme_&]:text-slate-800 [html.light-theme_&]:bg-slate-100 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Export Audit Trail to CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <input
                  type="text"
                  placeholder="Search audit history..."
                  value={historySearch}
                  onChange={e => { setHistorySearch(e.target.value); setHistoryPage(1); }}
                  className="w-full sm:w-52 px-3 py-1.5 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 placeholder:text-gray-500 focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            {(() => {
              const filteredLogs = (storeData.auditLogs || []).filter(log =>
                !historySearch ||
                log.entity.toLowerCase().includes(historySearch.toLowerCase()) ||
                log.details.toLowerCase().includes(historySearch.toLowerCase())
              );
              const paginatedLogs = paginateItems(filteredLogs, historyPage, 10);

              return (
                <>
                  <div className="space-y-2.5">
                    {paginatedLogs.map(log => (
                  <Card
                    key={log.id}
                    variant="glass"
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                            log.action === 'CREATED'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : log.action === 'DELETED'
                              ? 'bg-red-500/20 text-red-400'
                              : log.action === 'STATUS_CHANGE'
                              ? 'bg-cyan-500/20 text-cyan-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {log.action}
                        </span>
                        <strong className="text-white [html.light-theme_&]:text-slate-900">{log.entity}</strong>
                        <span className="text-gray-400">• {log.author}</span>
                      </div>
                      <p className="text-gray-300 [html.light-theme_&]:text-slate-600 mt-1">{log.details}</p>
                    </div>

                    <div className="text-[10px] text-gray-400 font-mono flex-shrink-0">
                      {log.dateStr}
                    </div>
                  </Card>
                ))}
                  </div>
                  <Pagination
                    currentPage={historyPage}
                    totalItems={filteredLogs.length}
                    pageSize={10}
                    onPageChange={setHistoryPage}
                    itemLabel="audit logs"
                  />
                </>
              );
            })()}
          </div>
        )}

        {/* SETTINGS / ADMIN SECURITY TAB */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white [html.light-theme_&]:text-slate-900">Admin Security & Infrastructure</h2>
              <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">Role-based privileges, authentication session, password management, and database connectivity</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              {/* My Admin Profile & Avatar Card */}
              <Card variant="glass" className="p-4 sm:p-5 space-y-4 border-white/15 [html.light-theme_&]:border-slate-200/80 lg:col-span-2">
                <div className="flex items-center gap-3 border-b border-white/10 [html.light-theme_&]:border-slate-200 pb-3">
                  <div className="w-11 h-11 rounded-full bg-rose-600 flex items-center justify-center text-white font-black text-sm overflow-hidden border border-white/20 flex-shrink-0">
                    {adminProfileAvatar ? (
                      <img src={adminProfileAvatar} alt={adminProfileName} className="w-full h-full object-cover" />
                    ) : (
                      <Crown className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">
                      My Admin Profile &amp; Avatar
                    </h3>
                    <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">
                      Update your display name, contact number, and profile picture shown across Navbar &amp; Reviews
                    </p>
                  </div>
                </div>
                <form onSubmit={handleSaveAdminProfile} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <ImageUploader
                    label="Admin Profile Picture / Avatar"
                    value={adminProfileAvatar}
                    onChange={setAdminProfileAvatar}
                    aspect="h-32"
                    hint="Upload avatar via ImgBB CDN"
                  />
                  <div className="space-y-3">
                    <Input
                      label="Display Name *"
                      value={adminProfileName}
                      onChange={e => setAdminProfileName(e.target.value)}
                      required
                    />
                    <Input
                      label="Phone / WhatsApp Number"
                      value={adminProfilePhone}
                      onChange={e => setAdminProfilePhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      loading={savingAdminProfile}
                      icon={<Save className="w-4 h-4" />}
                      className="w-full"
                    >
                      Save Admin Profile &amp; Photo
                    </Button>
                  </div>
                </form>
              </Card>

              {/* Change Password Card */}
              <Card variant="glass" className="p-4 sm:p-5 space-y-4 border-white/15 [html.light-theme_&]:border-slate-200/80">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-rose-400 [html.light-theme_&]:text-rose-600" />
                  <h3 className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">
                    Change Administrator Password
                  </h3>
                </div>
                <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">
                  Update your account master password. Minimum 6 characters required.
                </p>
                <form onSubmit={handleChangePassword} className="space-y-3 pt-1">
                  <Input
                    label="Current Password *"
                    type="password"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                  />
                  <Input
                    label="New Password (min 6 characters) *"
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new strong password"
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
                    variant="primary"
                    size="md"
                    loading={passwordLoading}
                    className="w-full mt-2"
                  >
                    Update Admin Password
                  </Button>
                </form>
              </Card>

              <div className="space-y-5">
                <Card variant="glass" className="p-4 sm:p-5 space-y-4 border-white/15 [html.light-theme_&]:border-slate-200/80">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 [html.light-theme_&]:text-emerald-600" />
                    <h3 className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">
                      Role-Based Access Control (RBAC)
                    </h3>
                  </div>
                  <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-600 leading-relaxed">
                    Administrative privileges are authenticated securely via verified session cookies and bcrypt-hashed credentials.
                  </p>
                  <div className="p-3 rounded-xl bg-white/5 [html.light-theme_&]:bg-slate-100 border border-white/10 [html.light-theme_&]:border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-gray-400 [html.light-theme_&]:text-slate-600">Authenticated As:</span>
                    <span className="font-extrabold text-emerald-400 [html.light-theme_&]:text-emerald-700 break-all">
                      {user?.email || user?.name || 'Administrator'} ({user?.role || 'admin'})
                    </span>
                  </div>
                </Card>

                <Card variant="glass" className="p-4 sm:p-5 space-y-3 border-white/15 [html.light-theme_&]:border-slate-200/80">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-400 [html.light-theme_&]:text-slate-500 uppercase tracking-wider">System Connectivity</h3>
                    <button
                      type="button"
                      onClick={checkSystemHealth}
                      className="text-[11px] font-bold text-rose-400 [html.light-theme_&]:text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Ping /api/health</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/10 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span>Live Database Health:</span>
                    {healthCheck?.status === 'ok' ? (
                      <span className="font-bold text-emerald-400 [html.light-theme_&]:text-emerald-700 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Connected (OK)
                      </span>
                    ) : (
                      <span className="font-bold text-red-400 [html.light-theme_&]:text-red-600">
                        {healthCheck?.category ? `Error (${healthCheck.category})` : 'Checking...'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/10 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span>Database Engine:</span>
                    <span className="font-bold text-emerald-400 [html.light-theme_&]:text-emerald-700">MongoDB Atlas Cloud</span>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/10 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span>Image Storage CDN:</span>
                    <span className="font-bold text-rose-400 [html.light-theme_&]:text-rose-600">ImgBB Direct Multipart API</span>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span>Authentication Provider:</span>
                    <span className="font-bold text-cyan-400 [html.light-theme_&]:text-cyan-700">Jose JWT & Firebase Auth</span>
                  </div>
                </Card>

                {/* Order Notification Channels Card */}
                <Card variant="glass" className="p-4 sm:p-5 space-y-3 border-white/15 [html.light-theme_&]:border-slate-200/80">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-rose-400 [html.light-theme_&]:text-rose-600" />
                    <h3 className="text-xs font-bold text-gray-400 [html.light-theme_&]:text-slate-500 uppercase tracking-wider">Order Alert Channels (Email + WP + Admin)</h3>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/10 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span className="flex items-center gap-1.5"><Bell className="w-3.5 h-3.5 text-emerald-400" /> Admin Panel Live Alerts:</span>
                    <span className="font-bold text-emerald-400 [html.light-theme_&]:text-emerald-700">Active (12s Auto-Sync + Bell)</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-white/10 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-cyan-400" /> Email ({notificationStatus?.adminEmail || 'saikatahmmad77@gmail.com'}):</span>
                    {notificationStatus?.emailConfigured ? (
                      <span className="font-bold text-emerald-400 [html.light-theme_&]:text-emerald-700">{notificationStatus.emailProvider} Active</span>
                    ) : (
                      <span className="font-bold text-amber-400">Set SMTP_USER & SMTP_PASS</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs py-1.5 text-gray-300 [html.light-theme_&]:text-slate-700">
                    <span className="flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-[#25D366]" /> Auto WhatsApp ({notificationStatus?.whatsappPhone || '+8801733185830'}):</span>
                    {notificationStatus?.whatsappAutoConfigured ? (
                      <span className="font-bold text-emerald-400 [html.light-theme_&]:text-emerald-700">{notificationStatus.whatsappProvider} Active</span>
                    ) : (
                      <span className="font-bold text-amber-400">Set CALLMEBOT_API_KEY (Receipt WA Active)</span>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
