export interface GameOption {
  id: string;
  name: string;
  sub: string;
  icon: string;
  color: string;
}

export interface CustomField {
  id: string;
  type: 'text' | 'email' | 'password' | 'tel' | 'device_selector';
  label: string;
  label_bn?: string;
  placeholder?: string;
  required?: boolean;
  options?: GameOption[];
  default?: string;
}

export interface PackageItem {
  id: string;
  name: string;
  price: number | null;
  originalPrice?: number | null;
  stock: boolean;
  stockQty?: number | null;
  icon?: string;
  badge?: string;
}

export interface GameItem {
  id: string;
  slug: string;
  name: string;
  name_bn?: string;
  category: string;
  category_name: string;
  badge: string;
  badge_color: string;
  poster: string;
  icon: string;
  product_type: 'login_purchase' | 'in_game_id' | 'physical_gadget';
  delivery_time: string;
  trust_tag: string;
  description: string;
  ratingAvg?: number;
  ratingCount?: number;
  brand?: string;
  sku?: string;
  stockCount?: number;
  warranty?: string;
  gallery?: string[];
  specs?: { label: string; value: string }[];
  highlights?: string[];
  rules: string[];
  custom_fields: CustomField[];
  packages: PackageItem[];
  active?: boolean;
  isArchived?: boolean;
  sortOrder?: number;
}

export interface CouponItem {
  id: string;
  code: string;
  discount: number;
  minSpend: number;
  description: string;
  colorClass: string;
  active: boolean;
  discountType?: 'fixed' | 'percent';
  maxDiscount?: number;
  maxUsage?: number;
  usageCount?: number;
  expiryDate?: string;
}

export interface TrustBadge {
  id: string;
  title: string;
  sub: string;
  icon: string;
}

export interface HeroSlide {
  id: string;
  gameId: string;
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  deliveryTime: string;
  image: string;
  color?: string;
  active?: boolean;
}

export interface BenefitItem {
  id?: string;
  icon: string;
  title: string;
  desc: string;
}

export interface WhyChooseUsSection {
  title: string;
  subtitle: string;
  benefits: BenefitItem[];
}

export interface FooterCustomLink {
  id: string;
  label: string;
  url: string;
}

export interface SiteSettings {
  siteName: string;
  logo: string;
  tickerText: string;
  heroBanner: string;
  heroTitle: string;
  heroSubtitle: string;
  supportPhone: string;
  whatsappUrl: string;
  facebookUrl: string;
  youtubeUrl?: string;
  telegramUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  discordUrl?: string;
  footerDescription?: string;
  footerCopyright?: string;
  footerDeveloperText?: string;
  footerPaymentLabel?: string;
  footerCustomLinks?: FooterCustomLink[];
  bkashNumber: string;
  nagadNumber: string;
  adminPin?: string;
  slides?: HeroSlide[];
  whyChooseUs?: WhyChooseUsSection;
  insideDhakaDeliveryFee?: number;
  outsideDhakaDeliveryFee?: number;
  freeDeliveryMinOrder?: number;
  enableCodForGadgets?: boolean;
}

export type OrderStatus = 'Pending' | 'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Completed' | 'Failed' | 'Refunded' | 'Cancelled';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  zone: 'inside_dhaka' | 'outside_dhaka';
  city: string;
  address: string;
  note?: string;
}

export interface OrderItem {
  id: string;
  userId?: string;
  orderType?: 'digital' | 'physical';
  gameId: string;
  gameName: string;
  packages: { id: string; name: string; price: number; quantity?: number }[];
  totalAmount: number;
  shippingFee?: number;
  shippingAddress?: ShippingAddress;
  courierName?: string;
  trackingCode?: string;
  paymentMethod: string;
  senderLastDigits: string;
  customData: Record<string, string>;
  status: OrderStatus;
  date: string;
  timestamp: number;
  adminNotes?: string;
  couponCode?: string;
  discountAmount?: number;
  reviewed?: boolean;
}

export type UserRole = 'user' | 'staff' | 'admin' | 'super_admin';

export interface UserProfile {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  avatar?: string;
  role: UserRole;
  password?: string;
  walletBalance?: number;
  status?: 'active' | 'suspended' | 'banned';
  ordersCount?: number;
  createdAt?: string | number;
  lastLogin?: number;
  lastLoginAt?: string;
}

export interface SessionItem {
  id: string;
  userId: string;
  token: string;
  expiresAt: number;
  ip?: string;
  userAgent?: string;
}

export interface AuditLogItem {
  id: string;
  action: 'CREATED' | 'UPDATED' | 'DELETED' | 'STATUS_CHANGE';
  entity: string;
  details: string;
  author: string;
  timestamp: number;
  dateStr: string;
}

export interface AdminNotification {
  id: string;
  type: 'NEW_ORDER' | 'ORDER_STATUS' | 'SYSTEM';
  orderId?: string;
  title: string;
  message: string;
  amount?: number;
  paymentMethod?: string;
  read: boolean;
  timestamp: number;
  dateStr: string;
}

export interface NotificationChannelStatus {
  adminInApp: boolean;
  emailConfigured: boolean;
  emailProvider: string | null;
  adminEmail: string;
  whatsappAutoConfigured: boolean;
  whatsappProvider: string | null;
  whatsappPhone: string;
}

export interface VisitorLogItem {
  id: string;
  visitorKey: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  country?: string;
  region?: string;
  city?: string;
  path: string;
  referrer?: string;
  device: 'Mobile' | 'Desktop' | 'Tablet';
  os?: string;
  browser?: string;
  timestamp: number;
  dateStr: string;
}

export interface ReviewItem {
  id: string;
  orderId?: string;
  userId?: string;
  customerName: string;
  customerAvatar?: string;
  gameId?: string;
  gameName?: string;
  packageName?: string;
  rating: number;
  comment: string;
  reviewImage?: string;
  verifiedPurchase: boolean;
  approved: boolean;
  timestamp: number;
  dateStr: string;
}

export interface StoreData {
  settings: SiteSettings;
  trustBadges: TrustBadge[];
  games: GameItem[];
  coupons: CouponItem[];
  orders: OrderItem[];
  auditLogs: AuditLogItem[];
  notifications?: AdminNotification[];
  visitors?: VisitorLogItem[];
  reviews?: ReviewItem[];
  users?: UserProfile[];
}
