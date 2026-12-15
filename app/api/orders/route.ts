import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getStoreData, createOrder, getMongoDb, logDbError } from '@/lib/db';
import { OrderItem, SiteSettings } from '@/lib/types';
import { OrderSubmissionSchema, sanitizeString } from '@/lib/validations';
import { getCurrentUser } from '@/lib/auth';
import { dispatchOrderNotifications } from '@/lib/notifications';
import { DEFAULT_SETTINGS } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = sanitizeString(searchParams.get('id') || '');
    const phone = sanitizeString(searchParams.get('phone') || '');
    const currentUser = await getCurrentUser(req);

    const db = await getMongoDb();
    if (!db) {
      logDbError('GET /api/orders');
      return NextResponse.json({ success: false, error: 'Database service unavailable' }, { status: 503 });
    }

    // 1. Specific Order Search
    if (orderId) {
      const match = await db.collection<OrderItem>('orders').findOne({
        id: { $regex: new RegExp(`^${orderId}$`, 'i') },
      });
      if (!match) {
        return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, order: match });
    }

    // 2. Guest Phone Number Tracking
    if (phone) {
      const cleanPhone = phone.trim();
      const matches = await db
        .collection<OrderItem>('orders')
        .find({
          $or: [
            { 'customData.whatsapp': { $regex: cleanPhone } },
            { 'customData.phone': { $regex: cleanPhone } },
            { senderLastDigits: { $regex: cleanPhone } },
          ],
        })
        .sort({ timestamp: -1 })
        .limit(50)
        .toArray();
      return NextResponse.json({ success: true, orders: matches });
    }

    // 3. Authenticated User Orders
    if (currentUser) {
      if (currentUser.role === 'admin' || currentUser.role === 'super_admin' || currentUser.role === 'staff') {
        const allOrders = await db.collection<OrderItem>('orders').find({}).sort({ timestamp: -1 }).limit(100).toArray();
        return NextResponse.json({ success: true, orders: allOrders });
      }

      const userOrders = await db
        .collection<OrderItem>('orders')
        .find({
          $or: [
            { userId: currentUser.id },
            ...(currentUser.email ? [{ 'customData.email': currentUser.email }, { 'customData.gmail': currentUser.email }] : []),
            ...(currentUser.phone ? [{ 'customData.whatsapp': currentUser.phone }, { 'customData.phone': currentUser.phone }, { senderLastDigits: currentUser.phone }] : []),
          ],
        })
        .sort({ timestamp: -1 })
        .limit(50)
        .toArray();
      return NextResponse.json({ success: true, orders: userOrders });
    }

    // Default: recent orders for guest exploration
    const recent = await db.collection<OrderItem>('orders').find({}).sort({ timestamp: -1 }).limit(20).toArray();
    return NextResponse.json({ success: true, orders: recent });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please log in or sign up to place an order.' },
        { status: 401 }
      );
    }

    const rawBody = await req.json();

    // Strict Zod schema validation
    const parsed = OrderSubmissionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed: ' + parsed.error.issues.map(i => i.message).join(', '),
        },
        { status: 400 }
      );
    }

    const { gameId, packageIds, cartItems, orderType, packages, paymentMethod, senderLastDigits, shippingAddress, customData, couponCode } = parsed.data;

    // Resolve packageIds: either provided or extracted from packages array
    const resolvedPackageIds = packageIds && packageIds.length > 0
      ? packageIds
      : (packages || []).map(p => p.id);

    if (resolvedPackageIds.length === 0 && (!cartItems || cartItems.length === 0)) {
      return NextResponse.json({ success: false, error: 'At least one item must be selected' }, { status: 400 });
    }

    // Extra sanitization
    const sanitizedGameId = sanitizeString(gameId);
    const sanitizedDigits = sanitizeString(senderLastDigits || 'COD');
    const sanitizedCoupon = couponCode ? sanitizeString(couponCode).toUpperCase() : undefined;

    const sanitizedCustomData: Record<string, any> = {};
    if (customData && typeof customData === 'object') {
      for (const [key, val] of Object.entries(customData)) {
        sanitizedCustomData[sanitizeString(key)] = typeof val === 'string' ? sanitizeString(val) : val;
      }
    }

    // Call atomic createOrder with SERVER-SIDE price recalculation (also saves Admin DB Notification)
    const savedOrder = await createOrder({
      gameId: sanitizedGameId,
      packageIds: resolvedPackageIds,
      cartItems,
      orderType,
      paymentMethod,
      senderLastDigits: sanitizedDigits,
      shippingAddress: shippingAddress
        ? {
            fullName: sanitizeString(shippingAddress.fullName),
            phone: sanitizeString(shippingAddress.phone),
            zone: shippingAddress.zone,
            city: sanitizeString(shippingAddress.city),
            address: sanitizeString(shippingAddress.address),
            note: shippingAddress.note ? sanitizeString(shippingAddress.note) : undefined,
          }
        : undefined,
      customData: sanitizedCustomData,
      couponCode: sanitizedCoupon,
      userId: currentUser?.id,
      userEmail: currentUser?.email,
    });

    // Load settings to resolve WhatsApp & store branding for notifications
    let siteSettings: Partial<SiteSettings> = DEFAULT_SETTINGS;
    try {
      const db = await getMongoDb();
      const settingsDoc = await db?.collection('settings').findOne({ _id: 'main' as any }, { projection: { _id: 0 } });
      if (settingsDoc?.settings) {
        siteSettings = { ...DEFAULT_SETTINGS, ...settingsDoc.settings };
      }
    } catch {
      // fallback to DEFAULT_SETTINGS
    }

    const customerEmail =
      (typeof sanitizedCustomData.email === 'string' && sanitizedCustomData.email) ||
      (typeof sanitizedCustomData.gmail === 'string' && sanitizedCustomData.gmail) ||
      currentUser?.email ||
      null;

    // Dispatch Email + WhatsApp alerts (awaited so serverless runtime does not terminate early)
    const notificationStatus = await dispatchOrderNotifications({
      order: savedOrder,
      settings: siteSettings,
      customerEmail,
    });

    revalidatePath('/', 'layout');

    return NextResponse.json({
      success: true,
      order: savedOrder,
      notifications: notificationStatus,
      message: `Order #${savedOrder.id} placed successfully! Delivery in 1-10 mins.`,
    });
  } catch (error: any) {
    logDbError('POST /api/orders', error);
    const isDbUnavailable = error?.message?.includes('Database') || error?.name?.includes('Mongo');
    return NextResponse.json(
      { success: false, error: isDbUnavailable ? 'Database service unavailable' : (error.message || 'Failed to place order') },
      { status: isDbUnavailable ? 503 : 400 }
    );
  }
}
