import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { findById } from '../models/user';

const router = Router();

// In-memory student stats
const studentStats: Record<string, {
  courses: number; live: number; videos: number; hours: number; certs: number;
}> = {};

function getStats(userId: string) {
  if (!studentStats[userId]) {
    studentStats[userId] = { courses: 0, live: 0, videos: 0, hours: 0, certs: 0 };
  }
  return studentStats[userId];
}

// ── GET /api/student/dashboard ───────────────────────────────────────
router.get('/dashboard', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'student') {
    res.status(403).json({ message: 'Access denied: student only' });
    return;
  }

  const user = findById(req.user.id);
  if (!user) { res.status(404).json({ message: 'User not found' }); return; }

  const stats = getStats(user.id);

  res.json({
    student: {
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      initials: `${user.firstName[0]}${user.lastName[0]}`.toUpperCase(),
    },
    stats,
  });
});

// ── POST /api/student/join-course ─────────────────────────────────────
router.post('/join-course', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'student') {
    res.status(403).json({ message: 'Access denied: student only' }); return;
  }
  const stats = getStats(req.user.id);
  stats.courses++;
  stats.hours = parseFloat((stats.hours + 1.5).toFixed(1));
  res.json({ message: 'Course joined', stats });
});

// ── POST /api/student/join-live ───────────────────────────────────────
router.post('/join-live', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'student') {
    res.status(403).json({ message: 'Access denied: student only' }); return;
  }
  const stats = getStats(req.user.id);
  stats.live++;
  stats.hours = parseFloat((stats.hours + 1).toFixed(1));
  res.json({ message: 'Live joined', stats });
});

// ── POST /api/student/watch-video ─────────────────────────────────────
router.post('/watch-video', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'student') {
    res.status(403).json({ message: 'Access denied: student only' }); return;
  }
  const stats = getStats(req.user.id);
  stats.videos++;
  stats.hours = parseFloat((stats.hours + 0.5).toFixed(1));
  res.json({ message: 'Video watched', stats });
});

// ── POST /api/student/earn-cert ───────────────────────────────────────
router.post('/earn-cert', requireAuth, (req: AuthRequest, res: Response): void => {
  if (req.user?.role !== 'student') {
    res.status(403).json({ message: 'Access denied: student only' }); return;
  }
  const stats = getStats(req.user.id);
  if (stats.courses === 0) {
    res.status(400).json({ message: 'Join a course first' }); return;
  }
  stats.certs++;
  res.json({ message: 'Certificate earned', stats });
});

export default router;
