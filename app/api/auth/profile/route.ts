import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, createSessionToken, COOKIE_NAME } from '@/lib/auth';
import { getMongoDb, addAuditLog, logDbError } from '@/lib/db';
import { ProfileUpdateSchema, sanitizeString } from '@/lib/validations';
import { UserProfile } from '@/lib/types';

export async function PATCH(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map(i => i.message).join(', ') },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    if (!db) {
      logDbError('PATCH /api/auth/profile');
      return NextResponse.json({ success: false, error: 'Database service unavailable' }, { status: 503 });
    }

    const cleanName = sanitizeString(parsed.data.name);
    const cleanPhone = parsed.data.phone !== undefined ? sanitizeString(parsed.data.phone) : currentUser.phone;
    const cleanAvatar = parsed.data.avatar !== undefined ? sanitizeString(parsed.data.avatar) : currentUser.avatar;

    await db.collection('users').updateOne(
      { id: currentUser.id },
      {
        $set: {
          name: cleanName,
          phone: cleanPhone || '',
          avatar: cleanAvatar || '',
        },
      }
    );

    // Sync updated name & avatar on existing reviews submitted by this user
    await db.collection('reviews').updateMany(
      { userId: currentUser.id },
      {
        $set: {
          customerName: cleanName,
          ...(cleanAvatar ? { customerAvatar: cleanAvatar } : { customerAvatar: '' }),
        },
      }
    );

    const updated = await db.collection<UserProfile>('users').findOne(
      { id: currentUser.id },
      { projection: { _id: 0, password: 0 } }
    );

    const token = await createSessionToken({
      userId: currentUser.id,
      role: currentUser.role,
      email: currentUser.email,
      phone: cleanPhone || undefined,
      name: cleanName,
    });

    await addAuditLog(
      'UPDATED',
      `Profile: ${currentUser.email || currentUser.id}`,
      `Updated own profile details (Name / Phone / Avatar)`,
      cleanName
    );

    const response = NextResponse.json({
      success: true,
      user: updated,
      message: 'Profile updated successfully!',
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    logDbError('PATCH /api/auth/profile', error);
    return NextResponse.json({ success: false, error: error.message || 'Failed to update profile' }, { status: 500 });
  }
}
