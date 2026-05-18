import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { findById } from '../models/user';

const router = Router();

// In-memory teacher stats (tied to user ID in production)
const teacherStats: Record<string, {
  courses: number; videos: number; lives: number; students: number; engage: number;
}> = {};

function getStats(userId: string) {
  if (!teacherStats[userId]) {
    teacherStats[userId] = { courses: 12, videos: 34, lives: 8, students: 247, engage: 87 };
  }
  return teacherStats[userId];
}

// ── GET /api/teacher/dashboard ───────────────────────────────────────
router.get('/dashboard', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'teacher') {
    res.status(403).json({ message: 'Access denied: teacher only' });
    return;
  }

  const user = findById(req.user.id);
  if (!user) { res.status(404).json({ message: 'User not found' }); return; }

  const stats = getStats(user.id);

  res.json({
    teacher: {
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      initials: `${user.firstName[0]}${user.lastName[0]}`.toUpperCase(),
    },
    stats,
  });
});

// ── POST /api/teacher/upload ──────────────────────────────────────────
router.post('/upload', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'teacher') {
    res.status(403).json({ message: 'Access denied: teacher only' });
    return;
  }
  const stats = getStats(req.user.id);
  stats.courses++;
  stats.videos++;
  res.json({ message: 'Course published', stats });
});

// ── POST /api/teacher/live ────────────────────────────────────────────
router.post('/live', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'teacher') {
    res.status(403).json({ message: 'Access denied: teacher only' });
    return;
  }
  const stats = getStats(req.user.id);
  stats.lives++;
  res.json({ message: 'Live session recorded', stats });
});

export default router;
