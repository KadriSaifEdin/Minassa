import bcrypt from 'bcryptjs';

export type Role = 'teacher' | 'student';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

// In-memory user store (replace with a real DB in production)
const users: User[] = [];
let nextId = 1;

// Seed a demo teacher and student so the app works out of the box
async function seed() {
  const teacherHash = await bcrypt.hash('teacher123', 10);
  const studentHash = await bcrypt.hash('student123', 10);

  users.push({
    id: String(nextId++),
    firstName: 'Mohamed',
    lastName: 'Salah',
    email: 'teacher@minassa.tn',
    passwordHash: teacherHash,
    role: 'teacher',
    createdAt: new Date(),
  });

  users.push({
    id: String(nextId++),
    firstName: 'Youssef',
    lastName: 'Ammar',
    email: 'student@minassa.tn',
    passwordHash: studentHash,
    role: 'student',
    createdAt: new Date(),
  });
}

seed().catch(console.error);

// ── CRUD helpers ────────────────────────────────────────────────────
export function findByEmail(email: string): User | undefined {
  return users.find(u => u.email.toLowerCase() === email.toLowerCase());
}

export function findById(id: string): User | undefined {
  return users.find(u => u.id === id);
}

export async function createUser(
  firstName: string,
  lastName: string,
  email: string,
  password: string,
  role: Role
): Promise<User> {
  if (findByEmail(email)) {
    throw new Error('Email already registered');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user: User = {
    id: String(nextId++),
    firstName,
    lastName,
    email,
    passwordHash,
    role,
    createdAt: new Date(),
  };
  users.push(user);
  return user;
}

export async function verifyPassword(user: User, password: string): Promise<boolean> {
  return bcrypt.compare(password, user.passwordHash);
}

export function safeUser(user: User) {
  const { passwordHash, ...safe } = user;
  return safe;
}
