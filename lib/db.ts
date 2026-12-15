import type { MongoClient } from 'mongodb';
import { getMongoClient, getMongoDb, logDbError } from './mongodb';
export { getMongoDb, logDbError, getMongoClient };
import { validateAccountFields } from './order-fields';
import {
  StoreData,
  SiteSettings,
  GameItem,
  PackageItem,
  CouponItem,
  OrderItem,
  AuditLogItem,
  AdminNotification,
  VisitorLogItem,
  ReviewItem,
  UserProfile,
  OrderStatus
} from './types';

/**
 * Record an audit log entry
 */
export async function recordAuditLog(log: {
  action: string;
  entity: string;
  entityId?: string;
  author: string;
  details: string;
}) {
  const upper = log.action.toUpperCase();
  const validAction: 'CREATED' | 'UPDATED' | 'DELETED' | 'STATUS_CHANGE' =
    upper === 'CREATED' || upper === 'DELETED' || upper === 'STATUS_CHANGE'
      ? (upper as any)
      : 'UPDATED';
  return addAuditLog(validAction, log.entity, log.details, log.author);
}

// In-memory fallback if database is cold-starting
const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Sonic's E-Shop",
  logo: "/logo.png",
  tickerText: "⚡ Delivery Time 1-10 Minutes • 100% Safe Top-Up Guarantee",
  heroBanner: "/banner.webp",
  heroTitle: "SONIC'S E-SHOP",
  heroSubtitle: "Game Top-Up & Digital Goods BD",
  supportPhone: "01733185830",
  whatsappUrl: "https://wa.me/8801733185830",
  facebookUrl: "https://facebook.com",
  bkashNumber: "01733185830",
  nagadNumber: "01733185830",
  slides: []
};

function getFormattedDate(): string {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

async function getRequiredMongoClient(action: string): Promise<MongoClient> {
  const mongo = await getMongoClient();
  if (!mongo) {
    logDbError(`lib/db.ts:${action}`);
    throw new Error('Database connection unavailable');
  }
  return mongo;
}

/**
 * Returns comprehensive store data from MongoDB Atlas
 */
export async function getStoreData(): Promise<StoreData> {
  const mongo = await getMongoClient();
  if (!mongo) {
    logDbError('lib/db.ts:getStoreData');
    return {
      settings: DEFAULT_SETTINGS,
      trustBadges: [],
      games: [],
      coupons: [],
      orders: [],
      auditLogs: [],
      users: []
    };
  }

  const db = mongo.db();
  const noId = { projection: { _id: 0 } };
  const [settingsDoc, games, coupons, orders, auditLogs, notifications, visitors, reviews, users] = await Promise.all([
    db.collection('settings').findOne({ _id: 'main' as any }, noId),
    db.collection<GameItem>('games').find({ isArchived: { $ne: true } }, noId).toArray(),
    db.collection<CouponItem>('coupons').find({}, noId).toArray(),
    db.collection<OrderItem>('orders').find({}, noId).sort({ timestamp: -1 }).limit(500).toArray(),
    db.collection<AuditLogItem>('auditLogs').find({}, noId).sort({ timestamp: -1 }).limit(500).toArray(),
    db.collection<AdminNotification>('notifications').find({}, noId).sort({ timestamp: -1 }).limit(50).toArray(),
    db.collection<VisitorLogItem>('visitors').find({}, { projection: { _id: 0, ip: 0 } }).sort({ timestamp: -1 }).toArray(),
    db.collection<ReviewItem>('reviews').find({}, noId).sort({ timestamp: -1 }).limit(300).toArray(),
    db.collection<UserProfile>('users').find({}, noId).sort({ createdAt: -1 }).toArray()
  ]);

  const sanitizedUsers = users.map(u => {
    const copy = { ...u };
    delete copy.password;
    return copy;
  });

  const mergedSettings: SiteSettings = {
    ...DEFAULT_SETTINGS,
    ...(settingsDoc?.settings || {}),
    slides: settingsDoc?.settings?.slides || []
  };

  const approvedReviews = (reviews || []).filter((r: any) => r.approved !== false);

  const normalizedGames = (games || []).map(g => {
    const productRevs = approvedReviews.filter(
      (r: any) =>
        (r.gameId && r.gameId === g.id) ||
        (r.gameName && r.gameName.toLowerCase() === (g.name || '').toLowerCase())
    );
    const revCount = productRevs.length;
    const revAvg =
      revCount > 0
        ? Number((productRevs.reduce((s: number, r: any) => s + (Number(r.rating) || 0), 0) / revCount).toFixed(1))
        : 0;
    return {
      ...g,
      poster: g.poster || (g as any).image || '/banner.webp',
      category_name: g.category_name || (g as any).publisher || g.category || 'Game Top-Up',
      badge: g.badge || 'HOT',
      badge_color: g.badge_color || '#e11d48',
      delivery_time: g.delivery_time || (g as any).deliveryTime || '1-10 Mins',
      ratingAvg: revAvg,
      ratingCount: revCount,
      packages: (g.packages || []).map(p => ({
        ...p,
        stock: p.stock ?? (p as any).inStock ?? true,
      })),
    };
  });

  const normalizedBadges = (settingsDoc?.trustBadges || []).map((b: any) => ({
    ...b,
    sub: b.sub || b.subtitle || '',
  }));

  // Ensure strictly plain serializable JSON objects for Next.js Server -> Client Component props
  return JSON.parse(JSON.stringify({
    settings: mergedSettings,
    trustBadges: normalizedBadges,
    games: normalizedGames,
    coupons: coupons || [],
    orders: orders || [],
    auditLogs: auditLogs || [],
    notifications: notifications || [],
    visitors: visitors || [],
    reviews: reviews || [],
    users: sanitizedUsers
  }));
}

/**
 * Add an audit log entry
 */
export async function addAuditLog(
  action: AuditLogItem['action'],
  entity: string,
  details: string,
  author: string = 'System'
): Promise<AuditLogItem> {
  const entry: AuditLogItem = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action,
    entity,
    details,
    author,
    timestamp: Date.now(),
    dateStr: getFormattedDate()
  };

  const mongo = await getMongoClient();
  if (mongo) {
    try {
      await mongo.db().collection('auditLogs').insertOne(entry as any);
    } catch (e) {
      console.warn('[MongoDB] Failed to log audit:', e);
    }
  }

  return entry;
}

/**
 * Update Site Settings & Trust Badges
 */
export async function updateSiteSettings(
  settings: Partial<SiteSettings>,
  trustBadges?: any[],
  author: string = 'admin'
) {
  const mongo = await getRequiredMongoClient('updateSiteSettings');

  const updateDoc: any = {};
  if (settings) updateDoc['settings'] = settings;
  if (Array.isArray(trustBadges)) updateDoc['trustBadges'] = trustBadges;

  await mongo.db().collection('settings').updateOne(
    { _id: 'main' as any },
    { $set: updateDoc },
    { upsert: true }
  );

  await addAuditLog('UPDATED', 'Site Settings & CMS', 'Updated branding, ticker, slides, or trust badges', author);
  return getStoreData();
}

/**
 * Save or update a game catalog item
 */
export async function saveGame(game: GameItem, author: string = 'admin'): Promise<GameItem> {
  const mongo = await getRequiredMongoClient('saveGame');

  const normalizedPackages = (game.packages || []).map((p: any) => ({
    ...p,
    stock: p.stock ?? p.inStock ?? true,
    inStock: p.stock ?? p.inStock ?? true,
  }));

  const docToSave: any = {
    ...game,
    poster: game.poster || (game as any).image || '/banner.webp',
    image: game.poster || (game as any).image || '/banner.webp',
    packages: normalizedPackages,
    active: game.active ?? true,
    isArchived: false,
  };
  delete docToSave._id;

  const existing = await mongo.db().collection<GameItem>('games').findOne({ id: game.id } as any);
  const isNew = !existing;

  await mongo.db().collection('games').updateOne(
    { id: game.id } as any,
    { $set: docToSave },
    { upsert: true }
  );

  await addAuditLog(
    isNew ? 'CREATED' : 'UPDATED',
    `Game: ${game.name}`,
    isNew ? 'Created new game catalog entry' : 'Updated game configuration and packages',
    author
  );

  return docToSave;
}

/**
 * Delete or soft-delete (archive) a game
 */
export async function deleteGame(gameId: string, author: string = 'admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('deleteGame');

  const db = mongo.db();
  const game = await db.collection<GameItem>('games').findOne({ id: gameId } as any);
  const gameName = game ? game.name : gameId;

  // Check if orders exist for this game -> soft delete/archive to protect data integrity
  const orderCount = await db.collection('orders').countDocuments({ gameId });
  if (orderCount > 0) {
    await db.collection('games').updateOne({ id: gameId } as any, { $set: { isArchived: true, active: false } });
    await addAuditLog('DELETED', `Game: ${gameName}`, `Soft-deleted/archived game with ${orderCount} historical orders`, author);
  } else {
    await db.collection('games').deleteOne({ id: gameId } as any);
    await addAuditLog('DELETED', `Game: ${gameName}`, `Hard deleted game with zero orders`, author);
  }

  return true;
}

/**
 * Save or update a package in a game
 */
export async function savePackage(gameId: string, pkg: PackageItem, author: string = 'admin'): Promise<PackageItem> {
  const mongo = await getRequiredMongoClient('savePackage');

  const db = mongo.db();
  const game = await db.collection<GameItem>('games').findOne({ id: gameId } as any);
  if (!game) throw new Error('Game not found');

  const normalizedPkg: PackageItem & { inStock?: boolean } = {
    ...pkg,
    stock: pkg.stock ?? (pkg as any).inStock ?? true,
    inStock: pkg.stock ?? (pkg as any).inStock ?? true,
  };

  if (!game.packages) game.packages = [];
  const pIndex = game.packages.findIndex(p => p.id === normalizedPkg.id);
  const isNew = pIndex === -1;
  if (isNew) {
    game.packages.push(normalizedPkg);
  } else {
    game.packages[pIndex] = normalizedPkg;
  }

  await db.collection('games').updateOne(
    { id: gameId } as any,
    { $set: { packages: game.packages } }
  );

  await addAuditLog(
    isNew ? 'CREATED' : 'UPDATED',
    `Package: ${normalizedPkg.name} (${game.name})`,
    `${isNew ? 'Added package' : 'Updated package'}: ৳${normalizedPkg.price} (${normalizedPkg.stock ? 'In Stock' : 'Out of Stock'})`,
    author
  );

  return normalizedPkg;
}

/**
 * Delete a package from a game
 */
export async function deletePackage(gameId: string, pkgId: string, author: string = 'admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('deletePackage');

  const db = mongo.db();
  const game = await db.collection<GameItem>('games').findOne({ id: gameId } as any);
  if (!game) throw new Error('Game not found');

  const pkg = game.packages?.find(p => p.id === pkgId);
  const pkgName = pkg ? pkg.name : pkgId;

  const updatedPackages = (game.packages || []).filter(p => p.id !== pkgId);
  await db.collection('games').updateOne(
    { id: gameId } as any,
    { $set: { packages: updatedPackages } }
  );

  await addAuditLog('DELETED', `Package: ${pkgName} (${game.name})`, `Deleted package ${pkgId}`, author);
  return true;
}

/**
 * Save or update a coupon
 */
export async function saveCoupon(coupon: CouponItem, author: string = 'admin'): Promise<CouponItem> {
  const mongo = await getRequiredMongoClient('saveCoupon');

  const docToSave = { ...coupon };
  delete (docToSave as any)._id;

  await mongo.db().collection('coupons').updateOne(
    { id: coupon.id } as any,
    { $set: docToSave },
    { upsert: true }
  );

  await addAuditLog(
    'UPDATED',
    `Coupon: ${coupon.code}`,
    `Updated coupon discount: ৳${coupon.discount}, min spend ৳${coupon.minSpend}, active: ${coupon.active}`,
    author
  );

  return coupon;
}

/**
 * Delete a coupon
 */
export async function deleteCoupon(couponId: string, author: string = 'admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('deleteCoupon');

  const db = mongo.db();
  const coupon = await db.collection<CouponItem>('coupons').findOne({ id: couponId } as any);
  const code = coupon ? coupon.code : couponId;

  await db.collection('coupons').deleteOne({ id: couponId } as any);
  await addAuditLog('DELETED', `Coupon: ${code}`, `Deleted coupon with ID ${couponId}`, author);
  return true;
}

/**
 * Atomic Order Creation with Server Price Recalculation & Fraud Prevention
 */
export async function createOrder(orderPayload: {
  gameId: string;
  packageIds: string[];
  cartItems?: { gameId: string; packageId: string; quantity: number; customData?: Record<string, any> }[];
  orderType?: 'digital' | 'physical';
  paymentMethod: 'bKash' | 'Nagad' | 'COD';
  senderLastDigits: string;
  shippingAddress?: {
    fullName: string;
    phone: string;
    zone: 'inside_dhaka' | 'outside_dhaka';
    city: string;
    address: string;
    note?: string;
  };
  customData: Record<string, any>;
  couponCode?: string;
  userId?: string;
  userEmail?: string;
}): Promise<OrderItem> {
  const mongo = await getRequiredMongoClient('createOrder');
  const db = mongo.db();

  const verifiedPackages: { id: string; name: string; price: number; quantity?: number }[] = [];
  const stockUpdates: { gameId: string; packageId: string; qty: number }[] = [];
  let calculatedSubtotal = 0;
  let primaryGameName = '';
  let isPhysicalOrder = orderPayload.orderType === 'physical';
  let hasDigitalItems = false;
  let hasPhysicalItems = false;
  const mergedCustomData: Record<string, string> = {};

  if (Array.isArray(orderPayload.cartItems) && orderPayload.cartItems.length > 0) {
    // Multi-item cart checkout (supports Only Digital, Only Physical, or Mixed Cart)
    const uniqueGameIds = Array.from(new Set(orderPayload.cartItems.map(ci => ci.gameId)));
    const cartGames = await db.collection<GameItem>('games').find({ id: { $in: uniqueGameIds } } as any).toArray();
    const gameMap = new Map(cartGames.map(g => [g.id, g]));

    for (const item of orderPayload.cartItems) {
      const g = gameMap.get(item.gameId);
      if (!g || g.isArchived || g.active === false) {
        throw new Error(`Product ${item.gameId} is currently unavailable`);
      }
      if (g.product_type === 'physical_gadget') {
        hasPhysicalItems = true;
        isPhysicalOrder = true;
      } else {
        hasDigitalItems = true;
        const itemInput = item.customData || orderPayload.customData || {};
        const check = validateAccountFields(g, itemInput);
        if (!check.valid) {
          throw new Error(`${g.name}: ${check.missingFields.join(', ')} required`);
        }
        for (const [k, v] of Object.entries(check.normalizedCustomData)) {
          mergedCustomData[uniqueGameIds.length > 1 ? `${g.id}_${k}` : k] = v;
        }
      }

      const pkg = g.packages?.find(p => p.id === item.packageId);
      if (!pkg) throw new Error(`Option ${item.packageId} not found in ${g.name}`);
      if (pkg.stock === false) throw new Error(`${g.name} (${pkg.name}) is currently out of stock`);
      const price = Number(pkg.price);
      if (isNaN(price) || price <= 0) throw new Error(`Invalid price configured for ${g.name}`);
      const qty = Math.max(1, Math.min(20, Number(item.quantity || 1)));
      if (typeof pkg.stockQty === 'number' && pkg.stockQty < qty) {
        throw new Error(`${g.name} (${pkg.name}) is out of stock or insufficient quantity`);
      }
      stockUpdates.push({ gameId: g.id, packageId: pkg.id, qty });
      verifiedPackages.push({
        id: pkg.id,
        name: `${g.name} — ${pkg.name}${qty > 1 ? ` x${qty}` : ''}`,
        price: price * qty,
        quantity: qty,
      });
      calculatedSubtotal += price * qty;
    }
    primaryGameName =
      uniqueGameIds.length === 1
        ? (gameMap.get(uniqueGameIds[0])?.name || 'Order')
        : `${uniqueGameIds.length} Store Items`;
  } else {
    // Single-product checkout (Digital Top-Up or Single Physical Gadget)
    const game = await db.collection<GameItem>('games').findOne({ id: orderPayload.gameId } as any);
    if (!game || game.isArchived || game.active === false) {
      throw new Error('Selected product is currently unavailable');
    }
    primaryGameName = game.name;
    if (game.product_type === 'physical_gadget') {
      hasPhysicalItems = true;
      isPhysicalOrder = true;
    } else {
      hasDigitalItems = true;
      const accountCheck = validateAccountFields(game, orderPayload.customData);
      if (!accountCheck.valid) {
        throw new Error(`Account info incomplete: ${accountCheck.missingFields.join(', ')}`);
      }
      orderPayload.customData = accountCheck.normalizedCustomData;
    }

    for (const pkgId of orderPayload.packageIds) {
      const pkg = game.packages?.find(p => p.id === pkgId);
      if (!pkg) throw new Error(`Package ${pkgId} not found in catalog`);
      if (pkg.stock === false) throw new Error(`Package ${pkg.name} is currently out of stock`);
      const price = Number(pkg.price);
      if (isNaN(price) || price <= 0) throw new Error(`Invalid price configured for package ${pkg.name}`);
      if (typeof pkg.stockQty === 'number' && pkg.stockQty < 1) {
        throw new Error(`Package ${pkg.name} is currently out of stock`);
      }
      stockUpdates.push({ gameId: game.id, packageId: pkg.id, qty: 1 });
      verifiedPackages.push({ id: pkg.id, name: pkg.name, price, quantity: 1 });
      calculatedSubtotal += price;
    }
  }

  // Strict Mixed Cart Rules:
  // - COD is ONLY permitted on pure physical-gadget carts (never when any digital item is present)
  // - Shipping address is required whenever physical gadgets are present
  if (hasDigitalItems && orderPayload.paymentMethod === 'COD') {
    throw new Error('Cash on Delivery is hidden and disabled when digital top-up items are in your order.');
  }
  if (!hasPhysicalItems && orderPayload.paymentMethod === 'COD') {
    throw new Error('Cash on Delivery is only available for physical gaming gadgets.');
  }
  if (hasPhysicalItems && !orderPayload.shippingAddress) {
    throw new Error('Shipping address is required for physical gadget delivery.');
  }

  // Load delivery fee settings (charged only when physical items exist)
  let shippingFee = 0;
  if (hasPhysicalItems && orderPayload.shippingAddress) {
    const settingsDoc = await db.collection('settings').findOne({ _id: 'main' as any });
    const s = settingsDoc?.settings || {};
    const insideFee = Number(s.insideDhakaDeliveryFee ?? 70);
    const outsideFee = Number(s.outsideDhakaDeliveryFee ?? 130);
    const freeMin = Number(s.freeDeliveryMinOrder ?? 0);
    if (freeMin > 0 && calculatedSubtotal >= freeMin) {
      shippingFee = 0;
    } else {
      shippingFee = orderPayload.shippingAddress.zone === 'inside_dhaka' ? insideFee : outsideFee;
    }
  }

  // 2. Server-side coupon verification
  let discount = 0;
  let appliedCouponCode: string | undefined = undefined;

  if (orderPayload.couponCode) {
    const cleanCode = orderPayload.couponCode.trim().toUpperCase();
    const coupon = await db.collection<CouponItem>('coupons').findOne({ code: cleanCode, active: true } as any);

    if (coupon) {
      if (calculatedSubtotal >= (coupon.minSpend || 0)) {
        if (!coupon.maxUsage || (coupon.usageCount || 0) < coupon.maxUsage) {
          discount = Math.min(coupon.discount, calculatedSubtotal);
          appliedCouponCode = coupon.code;
          await db.collection('coupons').updateOne({ code: cleanCode }, { $inc: { usageCount: 1 } });
        }
      }
    }
  }

  const finalTotal = Math.max(0, calculatedSubtotal - discount + shippingFee);

  // 3. Payment verification (bKash / Nagad require TrxID; COD uses 'COD')
  const trimmedDigits =
    orderPayload.paymentMethod === 'COD'
      ? 'COD'
      : (orderPayload.senderLastDigits || '').trim();

  if (orderPayload.paymentMethod !== 'COD') {
    if (trimmedDigits.length < 4) {
      throw new Error('Please enter a valid TrxID or sender last digits');
    }

    const duplicateProcessed = await db.collection<OrderItem>('orders').findOne({
      senderLastDigits: trimmedDigits,
      paymentMethod: orderPayload.paymentMethod,
      status: { $in: ['Completed', 'Delivered'] }
    } as any);

    if (duplicateProcessed) {
      throw new Error(`Transaction ID '${trimmedDigits}' has already been processed for order ${duplicateProcessed.id}`);
    }

    const recentDuplicate = await db.collection<OrderItem>('orders').findOne({
      gameId: orderPayload.gameId,
      totalAmount: finalTotal,
      senderLastDigits: trimmedDigits,
      paymentMethod: orderPayload.paymentMethod,
      status: { $in: ['Pending', 'Processing'] },
      timestamp: { $gte: Date.now() - 120000 }
    } as any);

    if (recentDuplicate) {
      throw new Error(`Duplicate submission detected. Order #${recentDuplicate.id} was just received.`);
    }
  }

  // 4. Generate unique Order ID
  const orderId = 'SONIC-' + Math.floor(100000 + Math.random() * 900000);
  const resolvedCustomData: Record<string, string> = {
    ...mergedCustomData,
    ...(orderPayload.customData || {}),
    ...(orderPayload.shippingAddress
      ? {
          customer_name: orderPayload.shippingAddress.fullName,
          phone: orderPayload.shippingAddress.phone,
          delivery_zone:
            orderPayload.shippingAddress.zone === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka',
          city: orderPayload.shippingAddress.city,
          address: orderPayload.shippingAddress.address,
        }
      : {}),
  };

  const newOrder: OrderItem = {
    id: orderId,
    userId: orderPayload.userId,
    orderType: isPhysicalOrder ? 'physical' : 'digital',
    gameId: orderPayload.gameId,
    gameName: primaryGameName,
    packages: verifiedPackages,
    totalAmount: finalTotal,
    ...(isPhysicalOrder ? { shippingFee, shippingAddress: orderPayload.shippingAddress } : {}),
    paymentMethod: orderPayload.paymentMethod,
    senderLastDigits: trimmedDigits,
    customData: resolvedCustomData,
    status: 'Pending',
    date: getFormattedDate(),
    timestamp: Date.now(),
    couponCode: appliedCouponCode,
    discountAmount: discount
  };

  await db.collection('orders').insertOne(newOrder as any);

  // Decrement admin-tracked stockQty & auto-mark Out of Stock if quantity reaches 0
  if (stockUpdates.length > 0) {
    for (const su of stockUpdates) {
      const targetGame = await db.collection<GameItem>('games').findOne({ id: su.gameId } as any);
      if (!targetGame || !Array.isArray(targetGame.packages)) continue;
      let changed = false;
      const updatedPkgs = targetGame.packages.map(p => {
        if (p.id !== su.packageId) return p;
        if (typeof p.stockQty !== 'number') return p;
        changed = true;
        const nextQty = Math.max(0, p.stockQty - su.qty);
        return {
          ...p,
          stockQty: nextQty,
          stock: nextQty > 0 ? p.stock !== false : false,
        };
      });
      if (changed) {
        await db.collection('games').updateOne(
          { id: su.gameId } as any,
          { $set: { packages: updatedPkgs } }
        );
      }
    }
  }

  // Create persistent in-app notification for Admin dashboard
  const pkgSummary = verifiedPackages.map(p => p.name).join(', ');
  const adminNotif: AdminNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: 'NEW_ORDER',
    orderId,
    title: `New Order #${orderId}`,
    message: `${primaryGameName} (${pkgSummary}) — ৳${finalTotal} via ${orderPayload.paymentMethod}`,
    amount: finalTotal,
    paymentMethod: orderPayload.paymentMethod,
    read: false,
    timestamp: newOrder.timestamp,
    dateStr: newOrder.date,
  };
  await db.collection('notifications').insertOne(adminNotif as any);

  await addAuditLog(
    'CREATED',
    `Order: ${orderId}`,
    `New order submitted for ${primaryGameName} (৳${finalTotal}) via ${orderPayload.paymentMethod}`,
    orderPayload.userEmail || orderPayload.userId || 'Customer'
  );

  return newOrder;
}

/**
 * Mark admin notifications as read
 */
export async function markNotificationsRead(notificationIds?: string[]): Promise<boolean> {
  const mongo = await getRequiredMongoClient('markNotificationsRead');
  const db = mongo.db();
  if (Array.isArray(notificationIds) && notificationIds.length > 0) {
    await db.collection('notifications').updateMany(
      { id: { $in: notificationIds } },
      { $set: { read: true } }
    );
  } else {
    await db.collection('notifications').updateMany(
      { read: false },
      { $set: { read: true } }
    );
  }
  return true;
}

/**
 * Update order status
 */
export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  author: string = 'admin',
  adminNotes?: string,
  courierName?: string,
  trackingCode?: string
): Promise<OrderItem> {
  const mongo = await getRequiredMongoClient('updateOrderStatus');

  const db = mongo.db();
  const order = await db.collection<OrderItem>('orders').findOne({ id: orderId } as any);
  if (!order) throw new Error('Order not found');

  const oldStatus = order.status;
  if (oldStatus === 'Completed') {
    throw new Error('Completed orders are locked and cannot be updated.');
  }
  const updateFields: any = { status: newStatus };
  if (adminNotes !== undefined) updateFields.adminNotes = adminNotes;
  if (courierName !== undefined) updateFields.courierName = courierName;
  if (trackingCode !== undefined) updateFields.trackingCode = trackingCode;

  await db.collection('orders').updateOne({ id: orderId } as any, { $set: updateFields });

  await addAuditLog(
    'STATUS_CHANGE',
    `Order: ${orderId}`,
    `Status updated from ${oldStatus} to ${newStatus}`,
    author
  );

  return { ...order, ...updateFields };
}

/**
 * Retrieve user profiles
 */
export async function getUsers(): Promise<UserProfile[]> {
  const mongo = await getMongoClient();
  if (!mongo) return [];

  const users = await mongo.db().collection<UserProfile>('users').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
  return users.map(u => {
    const copy = { ...u };
    delete copy.password;
    return copy;
  });
}

/**
 * Find user by ID or Email
 */
export async function getUserById(id: string): Promise<UserProfile | null> {
  const mongo = await getMongoClient();
  if (!mongo) return null;
  return mongo.db().collection<UserProfile>('users').findOne({ id } as any, { projection: { _id: 0 } });
}

export async function getUserByEmail(email: string): Promise<UserProfile | null> {
  const mongo = await getMongoClient();
  if (!mongo) return null;
  return mongo.db().collection<UserProfile>('users').findOne({ email: email.toLowerCase() } as any, { projection: { _id: 0 } });
}

/**
 * Delete an order from MongoDB
 */
export async function deleteOrder(orderId: string, author: string = 'admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('deleteOrder');
  const db = mongo.db();

  const existing = await db.collection<OrderItem>('orders').findOne({ id: orderId } as any);
  if (!existing) throw new Error('Order not found');

  await db.collection('orders').deleteOne({ id: orderId } as any);
  await addAuditLog(
    'DELETED',
    `Order: ${orderId}`,
    `Deleted order (${existing.gameName} - ৳${existing.totalAmount})`,
    author
  );
  return true;
}

/**
 * Update user profile or privileges
 */
export async function updateUser(
  userId: string,
  updates: Partial<UserProfile>,
  author: string = 'Admin'
): Promise<UserProfile | null> {
  const mongo = await getRequiredMongoClient('updateUser');

  const db = mongo.db();
  const docToSave: Record<string, any> = {};
  for (const [key, val] of Object.entries(updates)) {
    if (key === '_id' || key === 'password' || val === undefined || val === null) continue;
    docToSave[key] = val;
  }

  await db.collection('users').updateOne(
    { id: userId } as any,
    { $set: docToSave },
    { upsert: true }
  );

  const updated = await db.collection<UserProfile>('users').findOne({ id: userId } as any, { projection: { _id: 0 } });
  if (updated) {
    delete (updated as any).password;
  }

  await addAuditLog(
    'UPDATED',
    `User: ${updates.email || updates.name || userId}`,
    `Updated fields: ${Object.keys(docToSave).join(', ')}${docToSave.role ? ` (Role -> ${docToSave.role})` : ''}`,
    author
  );

  return updated;
}

/**
 * Create a new user/staff/admin directly from Admin Panel
 */
export async function createUserByAdmin(
  userData: {
    name: string;
    email: string;
    phone?: string | null;
    passwordHash: string;
    role: UserProfile['role'];
  },
  author: string = 'Admin'
): Promise<UserProfile> {
  const mongo = await getRequiredMongoClient('createUserByAdmin');
  const db = mongo.db();

  const cleanEmail = userData.email.toLowerCase().trim();
  const existing = await db.collection('users').findOne({ email: cleanEmail });
  if (existing) {
    throw new Error(`A user with email '${cleanEmail}' already exists.`);
  }

  const newUser: any = {
    id: `usr-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    name: userData.name.trim(),
    email: cleanEmail,
    ...(userData.phone ? { phone: userData.phone.trim() } : {}),
    password: userData.passwordHash,
    role: userData.role || 'user',
    status: 'active',
    createdAt: Date.now(),
  };

  await db.collection('users').insertOne(newUser);
  const { password: _, ...safeUser } = newUser;

  await addAuditLog(
    'CREATED',
    `User: ${cleanEmail}`,
    `Created user account with role '${newUser.role}'`,
    author
  );

  return safeUser as UserProfile;
}

/**
 * Delete a user account from MongoDB
 */
export async function deleteUser(userId: string, author: string = 'Admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('deleteUser');
  const db = mongo.db();

  const existing = await db.collection<UserProfile>('users').findOne({ id: userId } as any);
  if (!existing) throw new Error('User not found');

  await db.collection('users').deleteOne({ id: userId } as any);
  await addAuditLog(
    'DELETED',
    `User: ${existing.email || existing.name || userId}`,
    `Deleted user account (Role was: ${existing.role})`,
    author
  );
  return true;
}

/**
 * Fetch approved customer reviews
 */
export async function getApprovedReviews(limit: number = 200): Promise<ReviewItem[]> {
  const mongo = await getMongoClient();
  if (!mongo) return [];
  const items = await mongo
    .db()
    .collection<ReviewItem>('reviews')
    .find({ approved: { $ne: false } }, { projection: { _id: 0 } })
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray();
  return JSON.parse(JSON.stringify(items || []));
}

/**
 * Create a new customer review (verifying orderId if provided and blocking duplicate reviews per order)
 */
export async function createReview(input: {
  orderId?: string;
  userId?: string;
  customerName: string;
  customerAvatar?: string;
  gameId?: string;
  gameName?: string;
  rating: number;
  comment: string;
  reviewImage?: string;
}): Promise<ReviewItem> {
  const mongo = await getRequiredMongoClient('createReview');
  const db = mongo.db();

  let verifiedPurchase = false;
  let resolvedGameId = input.gameId;
  let resolvedGameName = input.gameName;
  let resolvedPackageName: string | undefined;
  let resolvedAvatar = input.customerAvatar?.trim() || undefined;
  const cleanOrderId = input.orderId?.trim().toUpperCase();

  if (!resolvedAvatar && input.userId) {
    const reviewer = await db.collection<UserProfile>('users').findOne({ id: input.userId } as any);
    if (reviewer?.avatar) resolvedAvatar = reviewer.avatar;
  }

  if (cleanOrderId) {
    const order = await db.collection<OrderItem>('orders').findOne({ id: cleanOrderId } as any);
    if (!order) {
      throw new Error(`Order '${cleanOrderId}' not found.`);
    }
    const existingForOrder = await db.collection<ReviewItem>('reviews').findOne({ orderId: cleanOrderId } as any);
    if (existingForOrder) {
      throw new Error(`A review has already been submitted for order #${cleanOrderId}.`);
    }
    verifiedPurchase = true;
    resolvedGameId = order.gameId;
    resolvedGameName = order.gameName;
    resolvedPackageName = (order.packages || []).map(p => p.name).join(', ') || undefined;
  }

  const now = Date.now();
  const newReview: ReviewItem = {
    id: `rev-${now}-${Math.floor(100 + Math.random() * 900)}`,
    ...(cleanOrderId ? { orderId: cleanOrderId } : {}),
    ...(input.userId ? { userId: input.userId } : {}),
    customerName: input.customerName.trim(),
    ...(resolvedAvatar ? { customerAvatar: resolvedAvatar } : {}),
    ...(resolvedGameId ? { gameId: resolvedGameId } : {}),
    ...(resolvedGameName ? { gameName: resolvedGameName } : {}),
    ...(resolvedPackageName ? { packageName: resolvedPackageName } : {}),
    rating: Math.min(5, Math.max(1, Math.round(input.rating))),
    comment: input.comment.trim(),
    ...(input.reviewImage?.trim() ? { reviewImage: input.reviewImage.trim() } : {}),
    verifiedPurchase,
    approved: true,
    timestamp: now,
    dateStr: getFormattedDate(),
  };

  await db.collection('reviews').insertOne(newReview as any);

  if (cleanOrderId) {
    await db.collection('orders').updateOne({ id: cleanOrderId } as any, { $set: { reviewed: true } });
  }

  await addAuditLog(
    'CREATED',
    `Review: ${newReview.id}`,
    `${newReview.rating}★ review by ${newReview.customerName}${cleanOrderId ? ` (Order #${cleanOrderId})` : ''}`,
    newReview.customerName
  );

  return newReview;
}

/**
 * Toggle review approval status (Admin moderation)
 */
export async function toggleReviewApproval(reviewId: string, author: string = 'Admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('toggleReviewApproval');
  const db = mongo.db();
  const existing = await db.collection<ReviewItem>('reviews').findOne({ id: reviewId } as any);
  if (!existing) throw new Error('Review not found');

  const nextApproved = existing.approved === false;
  await db.collection('reviews').updateOne({ id: reviewId } as any, { $set: { approved: nextApproved } });
  await addAuditLog('UPDATED', `Review: ${reviewId}`, `Visibility changed to ${nextApproved ? 'Approved' : 'Hidden'}`, author);
  return nextApproved;
}

/**
 * Delete a review (Admin moderation)
 */
export async function deleteReview(reviewId: string, author: string = 'Admin'): Promise<boolean> {
  const mongo = await getRequiredMongoClient('deleteReview');
  const db = mongo.db();
  const existing = await db.collection<ReviewItem>('reviews').findOne({ id: reviewId } as any);
  if (!existing) throw new Error('Review not found');

  await db.collection('reviews').deleteOne({ id: reviewId } as any);
  if (existing.orderId) {
    await db.collection('orders').updateOne({ id: existing.orderId } as any, { $set: { reviewed: false } });
  }
  await addAuditLog('DELETED', `Review: ${reviewId}`, `Deleted review by ${existing.customerName}`, author);
  return true;
}
