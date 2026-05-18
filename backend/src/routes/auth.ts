import { Router, Request, Response } from 'express';
import { findByEmail, createUser, verifyPassword, safeUser, Role } from '../models/user';
import { signToken } from '../middleware/auth';

const router = Router();

// ── POST /api/auth/signup ────────────────────────────────────────────
router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  const { firstName, lastName, email, password, role } = req.body;

  if (!firstName || !lastName || !email || !password || !role) {
    res.status(400).json({ message: 'All fields are required' });
    return;
  }

  if (!['teacher', 'student'].includes(role)) {
    res.status(400).json({ message: 'Role must be teacher or student' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: 'Password must be at least 6 characters' });
    return;
  }

  try {
    const user = await createUser(firstName, lastName, email, password, role as Role);
    const token = signToken({ userId: user.id, role: user.role });

    res.status(201).json({
      token,
      user: safeUser(user),
    });
  } catch (err: any) {
    res.status(409).json({ message: err.message || 'Registration failed' });
  }
});

// ── POST /api/auth/signin ────────────────────────────────────────────
router.post('/signin', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ message: 'Email and password are required' });
    return;
  }

  const user = findByEmail(email);

  if (!user) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  const valid = await verifyPassword(user, password);

  if (!valid) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  const token = signToken({ userId: user.id, role: user.role });

  res.json({
    token,
    user: safeUser(user),
    role: user.role,
  });
});

export default router;
