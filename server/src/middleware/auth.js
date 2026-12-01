/**
 * AUTH MIDDLEWARE
 *  authenticateToken → route requires a logged-in user (reads "Authorization: Bearer <token>")
 *  requireRoles(...) → route requires one of the given roles (e.g. requireRoles('ADMIN'))
 *
 *  JWT_SECRET: set your own secret in a .env file in the project root:
 *      JWT_SECRET=some-long-random-text
 *  (the fallback below is only for local development)
 */
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'studeval-secret-key-2026';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

export const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient privileges' });
    }
    next();
  };
};

export const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

