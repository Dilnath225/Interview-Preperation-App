import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import { broadcastLiveTelemetryPing } from '../sockets/telemetry';

const router = Router();

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * POST /api/telemetry/ping
 * Enterprise Background & Foreground telemetry ping endpoint.
 * Called by expo-task-manager when app is minimized, locked, or woken by geofence/SLC.
 */
router.post('/ping', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { latitude, longitude, accuracy, activityContext = 'IDLE' } = req.body;

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ success: false, message: 'Invalid coordinates' });
    }

    const now = new Date();

    const prevUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { lastLat: true, lastLng: true, lastSeenAt: true },
    });

    // Update user presence in DB using authoritative server time
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        lastLat: latitude,
        lastLng: longitude,
        isOnline: true,
        lastSeenAt: now,
      },
      select: { id: true, name: true, email: true },
    });

    // Persist location trail record whenever moved >= 8m or >= 15s since last log
    const movedMeters =
      prevUser?.lastLat != null && prevUser?.lastLng != null
        ? haversineMeters(prevUser.lastLat, prevUser.lastLng, latitude, longitude)
        : Infinity;
    const elapsedMs = prevUser?.lastSeenAt ? now.getTime() - prevUser.lastSeenAt.getTime() : Infinity;

    if (movedMeters >= 8 || elapsedMs >= 15_000) {
      await prisma.userLocationLog.create({
        data: {
          userId,
          latitude,
          longitude,
          accuracy: accuracy != null ? Number(accuracy) : null,
          activityContext: String(activityContext),
          recordedAt: now,
        },
      });
    }

    // Immediately push live telemetry to Super-Admin Ops map
    broadcastLiveTelemetryPing({
      userId: user.id,
      name: user.name,
      email: user.email,
      latitude,
      longitude,
      accuracy: accuracy != null ? Number(accuracy) : undefined,
      activityContext,
      timestamp: now.getTime(),
    });

    return res.json({ success: true, timestamp: now.getTime() });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
