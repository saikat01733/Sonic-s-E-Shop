import { NextResponse } from 'next/server';
import { getStoreData } from '@/lib/db';
import { isMongoConnected } from '@/lib/mongodb';
import { isFirebaseConfigured } from '@/lib/firebase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getStoreData();
    const mongoStatus = await isMongoConnected();
    const firebaseStatus = isFirebaseConfigured();

    // Mask sensitive admin pin & admin-only stockQty in public endpoint
    const publicSettings = { ...data.settings };
    delete (publicSettings as any).adminPin;

    const publicGames = (data.games || []).map(g => ({
      ...g,
      packages: (g.packages || []).map(({ stockQty: _omit, ...pkg }) => pkg),
    }));

    return NextResponse.json({
      success: true,
      data: {
        settings: publicSettings,
        trustBadges: data.trustBadges,
        games: publicGames,
        coupons: data.coupons.filter(c => c.active),
        system: {
          mongoConnected: mongoStatus,
          firebaseConfigured: firebaseStatus
        }
      }
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch site data' },
      { status: 500 }
    );
  }
}
