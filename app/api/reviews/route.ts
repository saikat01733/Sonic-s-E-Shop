import { NextRequest, NextResponse } from 'next/server';
import { createReview, getApprovedReviews, logDbError } from '@/lib/db';
import { ReviewSubmissionSchema, sanitizeString } from '@/lib/validations';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    const reviews = await getApprovedReviews(200);
    const totalReviews = reviews.length;
    const sumRatings = reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
    const averageRating = totalReviews > 0 ? Number((sumRatings / totalReviews).toFixed(1)) : 5.0;

    const countsByStar: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
      countsByStar[star] = (countsByStar[star] || 0) + 1;
    }

    return NextResponse.json({
      success: true,
      reviews,
      stats: {
        totalReviews,
        averageRating,
        countsByStar,
      },
    });
  } catch (error: any) {
    logDbError('GET /api/reviews', error);
    return NextResponse.json({ success: false, error: 'Failed to load reviews' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ReviewSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues.map(i => i.message).join(', ') },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser(req);
    const { orderId, customerName, customerAvatar, gameId, gameName, rating, comment, reviewImage } = parsed.data;

    const saved = await createReview({
      orderId: orderId ? sanitizeString(orderId) : undefined,
      userId: currentUser?.id,
      customerName: sanitizeString(customerName),
      customerAvatar: customerAvatar ? sanitizeString(customerAvatar) : currentUser?.avatar,
      gameId: gameId ? sanitizeString(gameId) : undefined,
      gameName: gameName ? sanitizeString(gameName) : undefined,
      rating,
      comment: sanitizeString(comment),
      reviewImage: reviewImage ? sanitizeString(reviewImage) : undefined,
    });

    return NextResponse.json({
      success: true,
      review: saved,
      message: 'Thank you for your review!',
    });
  } catch (error: any) {
    logDbError('POST /api/reviews', error);
    const status = error?.message?.includes('Database') ? 503 : 400;
    return NextResponse.json({ success: false, error: error.message || 'Failed to submit review' }, { status });
  }
}
