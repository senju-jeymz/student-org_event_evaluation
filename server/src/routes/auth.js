/**
 * =====================================================================
 *  AUTH ROUTES  (/api/auth/...)
 * =====================================================================
 *  POST /api/auth/login        → username/email + password → { token, user }
 *  GET  /api/auth/me           → the logged-in user's profile
 *  PUT  /api/auth/me/program   → STUDENT saves the program they picked after login
 *  GET  /api/auth/accounts     → list of all accounts (OSA ADMIN ONLY)
 *
 *  The `user.role` returned at login decides which dashboard opens
 *  (see src/App.jsx → getHomeTabForRole).
 * =====================================================================
 */
import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';
import { generateToken, authenticateToken, requireRoles } from '../middleware/auth.js';
import { PROGRAMS, getCollegeForProgram } from '../../../src/config/organizationConfig.js';

const router = express.Router();

// Never send the password hash to the browser
const safe = (user) => {
  if (!user) return null;
  const { password: _ignored, ...rest } = user;
  return rest;
};

// ---------------------------------------------------------------------
// LOGIN
// ---------------------------------------------------------------------
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const login = String(username).trim().toLowerCase();

    // Lookup user by username OR email
    const user = await prisma.user.findFirst({
      where: { OR: [{ username: login }, { email: login }] }
    });

    // Passwords are stored as bcrypt hashes (see server/src/seed.js).
    // (The old "plain text password" shortcut was removed: it let someone
    //  log in by sending the stored hash itself.)
    const passwordMatches = user ? await bcrypt.compare(String(password), user.password).catch(() => false) : false;

    if (!user || !passwordMatches) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    res.json({ token: generateToken(user), user: safe(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// ---------------------------------------------------------------------
// CURRENT USER
// ---------------------------------------------------------------------
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(safe(user));
  } catch (err) {
    console.error('Fetch me error:', err);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// ---------------------------------------------------------------------
// STUDENT PROGRAM (asked right after a student logs in)
// Saves the program code + its college as the student's department.
// ---------------------------------------------------------------------
router.put('/me/program', authenticateToken, requireRoles('STUDENT'), async (req, res) => {
  try {
    const { program } = req.body || {};
    const college = getCollegeForProgram(program);
    if (!college) {
      return res.status(400).json({
        error: 'Unknown program. Choose one of: ' + PROGRAMS.map(p => p.code).join(', ')
      });
    }
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { program, department: college }
    });
    res.json(safe(updated));
  } catch (err) {
    console.error('Save program error:', err);
    res.status(500).json({ error: 'Failed to save program' });
  }
});

// ---------------------------------------------------------------------
// ACCOUNT LIST — OSA admin only (was public before, which exposed every
// president's username to anyone who opened the site)
// ---------------------------------------------------------------------
router.get('/accounts', authenticateToken, requireRoles('ADMIN'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, username: true, name: true, email: true, role: true,
        organizationId: true, title: true, avatar: true, adviser: true,
        studentId: true, department: true, program: true, yearLevel: true
      },
      orderBy: { role: 'asc' }
    });
    res.json(users);
  } catch (err) {
    console.error('Fetch accounts error:', err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

export default router;
