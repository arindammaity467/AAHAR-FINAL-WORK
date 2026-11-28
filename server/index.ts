import './loadEnv.ts';
import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'node:http';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import {
  appendActivityLog,
  readDatabase,
  toPublicUser,
  UPLOADS_DIR,
  writeDatabase,
  type StoredUser,
} from './storage.ts';
import {
  createConfiguredDevelopmentAdmin,
  matchesConfiguredDevelopmentAdmin,
} from './adminAuth.ts';
import {
  canAccessOrder,
  canManageReservation,
  getReservationsForUser,
} from './accessControl.ts';
import {
  cancelReservationInMongo,
  deleteDishFromMongo,
  findUserInMongoByEmail,
  findUserInMongoById,
  getMongoStatus,
  initMongo,
  logAuthEventToMongo,
  recordUserLoginInMongo,
  saveActivityLogToMongo,
  saveDishToMongo,
  saveInquiryToMongo,
  saveOrderToMongo,
  saveReservationToMongo,
  saveReviewToMongo,
  saveUserToMongo,
  syncSeedUsersToMongo,
  updateOrderStatusInMongo,
} from './mongo.ts';
import {
  getCloudinaryStatus,
  isCloudinaryConfigured,
  uploadToCloudinary,
  type CloudinaryUploadResult,
} from './cloudinary.ts';
import {
  calculateOrderTotals,
  generateOrderNumber,
  getNextKitchenStage,
  toPublicOrderStatus,
  validateCheckoutInput,
} from '../src/utils/orderHelpers.ts';
import {
  generateReservationCode,
  SEATING_ZONES,
} from '../src/utils/reservationHelpers.ts';
import {
  computeAdminMetrics,
  validateDishInput,
  validateLoginInput,
  validateRegisterInput,
} from '../src/utils/authHelpers.ts';
import { validateContactForm } from '../src/utils/catalogHelpers.ts';
import { validateImageFile } from '../src/utils/formatters.ts';
import {
  ORDER_TRACKER_STAGES,
  PREPARATION_STYLES,
} from '../src/types/index.ts';
import type {
  ActivityLog,
  CartItem,
  DiningMode,
  GuestReview,
  MenuItem,
  PaymentMethod,
  OrderRecord,
  PrivateInquiryRecord,
  ReservationRecord,
  User,
} from '../src/types/index.ts';

const PORT = Number.parseInt(process.env.PORT ?? '3000', 10);
const JWT_SECRET = process.env.JWT_SECRET?.trim();

if (process.env.NODE_ENV === 'production' && (!JWT_SECRET || JWT_SECRET.length < 32)) {
  throw new Error('Production requires a JWT_SECRET of at least 32 characters.');
}

const ACTIVE_JWT_SECRET = JWT_SECRET || 'local-development-only-secret';
const configuredDevelopmentAdmin =
  createConfiguredDevelopmentAdmin(process.env);

interface JwtPayload {
  sub: string;
  email: string;
  role: 'Admin' | 'User';
  name: string;
}

interface AuthedRequest extends Request {
  authUser?: User;
}

function isDiningMode(value: unknown): value is DiningMode {
  return value === 'delivery' || value === 'pickup' || value === 'dine-in';
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'cod' || value === 'upi' || value === 'card-at-venue';
}

function isOrderStage(value: unknown): value is OrderRecord['status'] {
  return (
    typeof value === 'string' &&
    ORDER_TRACKER_STAGES.some((stage) => stage === value)
  );
}

function signToken(user: User): string {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  return jwt.sign(payload, ACTIVE_JWT_SECRET, { expiresIn: '7d' });
}

async function resolveUserFromToken(token: string): Promise<User | null> {
  try {
    const decoded = jwt.verify(token, ACTIVE_JWT_SECRET) as JwtPayload;
    if (
      configuredDevelopmentAdmin &&
      decoded.sub === configuredDevelopmentAdmin.id
    ) {
      return toPublicUser(configuredDevelopmentAdmin);
    }

    // Check MongoDB first
    const mongoUser = await findUserInMongoById(decoded.sub);
    if (mongoUser) return toPublicUser(mongoUser);

    // Fall back to local store
    const db = readDatabase();
    const match = db.users.find((u) => u.id === decoded.sub);
    return match ? toPublicUser(match) : null;
  } catch {
    return null;
  }
}

async function extractBearerUser(req: Request): Promise<User | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token ? resolveUserFromToken(token) : null;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const user = await extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const user = await extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Staff authentication required.' });
    return;
  }
  if (user.role !== 'Admin') {
    res.status(403).json({
      error: 'Administrator privileges are required for this action.',
    });
    return;
  }
  req.authUser = user;
  next();
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const base = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .slice(0, 32);
    cb(null, `${base || 'dish'}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const check = validateImageFile({ type: file.mimetype, size: 1024 });
    if (!check.valid) {
      cb(new Error(check.error ?? 'Invalid file type.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  // Ensure database is seeded cleanly on boot
  const initialDb = readDatabase();

  // Initialize MongoDB connection if MONGODB_URI is provided and sync initial users
  await initMongo();
  await syncSeedUsersToMongo(initialDb.users);

  const app = express();
  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH'],
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !token) {
      next(new Error('Authentication required.'));
      return;
    }

    const user = await resolveUserFromToken(token);
    if (!user) {
      next(new Error('Authentication required.'));
      return;
    }

    socket.data.authUser = user;
    next();
  });

  io.on('connection', (socket) => {
    const user = socket.data.authUser as User;
    if (user.role === 'Admin') {
      socket.join('admin:orders');
    }

    socket.on('order:join', (orderId: string) => {
      if (typeof orderId !== 'string' || !orderId) return;
      const order = readDatabase().orders.find((entry) => entry.id === orderId);
      if (order && canAccessOrder(order, user)) {
        socket.join(`order:${order.id}`);
      }
    });

    socket.on('order:leave', (orderId: string) => {
      if (typeof orderId === 'string' && orderId) {
        socket.leave(`order:${orderId}`);
      }
    });
  });

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  // Serve uploaded dish images cleanly
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    const db = readDatabase();
    res.json({
      status: 'ok',
      service: 'AAHAR SaaS API',
      dishes: db.menu.length,
      mongo: getMongoStatus(),
      cloudinary: getCloudinaryStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/system/database', (_req, res) => {
    res.json({ mongo: getMongoStatus() });
  });

  app.get('/api/system/cloudinary', (_req, res) => {
    res.json({ cloudinary: getCloudinaryStatus() });
  });

  // ---------------------------------------------------------------------------
  // Phase 4: Authentication & Role-Based Endpoints
  // ---------------------------------------------------------------------------
  app.post('/api/auth/register', async (req, res) => {
    const { name = '', email = '', password = '', confirmPassword } = req.body ?? {};
    const errors = validateRegisterInput({
      name: String(name),
      email: String(email),
      password: String(password),
      confirmPassword:
        confirmPassword !== undefined ? String(confirmPassword) : String(password),
    });
    if (Object.keys(errors).length > 0) {
      const firstErr = Object.values(errors)[0];
      res.status(400).json({ error: firstErr, errors });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const db = readDatabase();

    // Check MongoDB first, then local DB
    const existingInMongo = await findUserInMongoByEmail(normalizedEmail);
    const existingInLocal = db.users.some((u) => u.email.toLowerCase() === normalizedEmail);

    if (existingInMongo || existingInLocal) {
      await logAuthEventToMongo({
        eventType: 'signup',
        email: normalizedEmail,
        name: String(name).trim(),
        role: 'User',
        success: false,
        reason: 'Email already registered',
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'] as string,
      });
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in.',
      });
      return;
    }

    const now = new Date().toISOString();
    const createdUser: StoredUser = {
      id: `usr-${Date.now()}`,
      name: String(name).trim(),
      email: normalizedEmail,
      role: 'User' as const,
      passwordHash: bcrypt.hashSync(String(password), 10),
      createdAt: now,
      lastLoginAt: now,
      updatedAt: now,
    };

    // Save user to MongoDB users collection
    await saveUserToMongo(createdUser);

    // Record signup event in MongoDB auth_logs
    await logAuthEventToMongo({
      eventType: 'signup',
      userId: createdUser.id,
      email: normalizedEmail,
      name: createdUser.name,
      role: 'User',
      success: true,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] as string,
    });

    // Also persist to local database for resilience
    db.users.push(createdUser);
    appendActivityLog(
      db,
      `${createdUser.name} (Guest)`,
      'Registered new guest account',
      createdUser.email,
    );
    writeDatabase(db);

    const safeUser = toPublicUser(createdUser);
    res.status(201).json({ token: signToken(safeUser), user: safeUser });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email = '', password = '' } = req.body ?? {};
    const errors = validateLoginInput({
      email: String(email),
      password: String(password),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const db = readDatabase();

    // Check MongoDB first, then local DB
    let user = await findUserInMongoByEmail(normalizedEmail);
    if (!user) {
      user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail) || null;
      if (user) {
        // Sync local user into MongoDB
        await saveUserToMongo(user);
      }
    }

    const isGuestMatch = user && bcrypt.compareSync(String(password), user.passwordHash);

    if (!user || !isGuestMatch) {
      await logAuthEventToMongo({
        eventType: 'guest_login',
        email: normalizedEmail,
        success: false,
        reason: 'Invalid email address or password',
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'] as string,
      });
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    const now = new Date().toISOString();
    user.lastLoginAt = now;
    user.updatedAt = now;

    // Record login in MongoDB users collection & auth_logs
    await recordUserLoginInMongo(user.id, {
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] as string,
    });

    await logAuthEventToMongo({
      eventType: 'guest_login',
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      success: true,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] as string,
    });

    // Update local database
    const localIdx = db.users.findIndex((u) => u.id === user!.id || u.email.toLowerCase() === normalizedEmail);
    if (localIdx >= 0) {
      db.users[localIdx].lastLoginAt = now;
      db.users[localIdx].updatedAt = now;
      writeDatabase(db);
    }

    const safeUser = toPublicUser(user);
    res.json({ token: signToken(safeUser), user: safeUser });
  });

  app.post('/api/auth/admin-login', async (req, res) => {
    const { email = '', password = '' } = req.body ?? {};
    const errors = validateLoginInput({
      email: String(email),
      password: String(password),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const db = readDatabase();

    if (
      matchesConfiguredDevelopmentAdmin(
        normalizedEmail,
        String(password),
        configuredDevelopmentAdmin,
      )
    ) {
      const safeUser = toPublicUser(configuredDevelopmentAdmin);
      await logAuthEventToMongo({
        eventType: 'staff_login',
        userId: safeUser.id,
        email: safeUser.email,
        name: safeUser.name,
        role: safeUser.role,
        success: true,
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'] as string,
      });
      res.json({ token: signToken(safeUser), user: safeUser });
      return;
    }

    // Check MongoDB first, then local DB
    let user = await findUserInMongoByEmail(normalizedEmail);
    if (!user) {
      user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail) || null;
      if (user) {
        await saveUserToMongo(user);
      }
    }

    const isChefMatch = user && bcrypt.compareSync(String(password), user.passwordHash);

    if (!user || !isChefMatch) {
      await logAuthEventToMongo({
        eventType: 'staff_login',
        email: normalizedEmail,
        success: false,
        reason: 'Invalid staff credentials',
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'] as string,
      });
      res.status(401).json({ error: 'Invalid staff credentials.' });
      return;
    }

    if (user.role !== 'Admin') {
      await logAuthEventToMongo({
        eventType: 'staff_login',
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        success: false,
        reason: 'Insufficient staff privileges (Guest profile)',
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'] as string,
      });
      res.status(403).json({
        error:
          'This account belongs to a Guest profile. Use the Guest Sign In portal or sign in with Chef / Staff credentials.',
      });
      return;
    }

    const now = new Date().toISOString();
    user.lastLoginAt = now;
    user.updatedAt = now;

    // Record login in MongoDB users collection & auth_logs
    await recordUserLoginInMongo(user.id, {
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] as string,
    });

    await logAuthEventToMongo({
      eventType: 'staff_login',
      userId: user.id,
      email: user.email,
      name: user.name,
      role: 'Admin',
      success: true,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] as string,
    });

    // Also record activity log in MongoDB and local store
    const logEntry: ActivityLog = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${user.name} (Admin)`,
      action: 'Signed in to Operations Console',
      target: 'Staff Portal',
      timestamp: now,
    };
    await saveActivityLogToMongo(logEntry);

    const localIdx = db.users.findIndex((u) => u.id === user!.id || u.email.toLowerCase() === normalizedEmail);
    if (localIdx >= 0) {
      db.users[localIdx].lastLoginAt = now;
      db.users[localIdx].updatedAt = now;
    }
    db.activityLogs = [logEntry, ...db.activityLogs].slice(0, 60);
    writeDatabase(db);

    const safeUser = toPublicUser(user);
    res.json({ token: signToken(safeUser), user: safeUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.authUser });
  });

  // ---------------------------------------------------------------------------
  // Phase 5: Menu Catalog & Multer Image Upload APIs
  // ---------------------------------------------------------------------------
  app.get('/api/menu', (req, res) => {
    const db = readDatabase();
    let items = db.menu;
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const availableOnly = req.query.availableOnly === 'true';
    if (category && category !== 'All') {
      items = items.filter((item) => item.category === category);
    }
    if (availableOnly) {
      items = items.filter((item) => item.availability);
    }
    res.json({ items });
  });

  app.get('/api/menu/:id', (req, res) => {
    const db = readDatabase();
    const found = db.menu.find((m) => m.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }
    res.json({ item: found });
  });

  app.post(
    '/api/upload',
    requireAdmin,
    (req: AuthedRequest, res: Response, next: NextFunction) => {
      upload.single('image')(req, res, (err: unknown) => {
        if (err instanceof Error) {
          res.status(400).json({ error: err.message });
          return;
        }
        next();
      });
    },
    async (req: AuthedRequest, res: Response) => {
      if (!req.file) {
        res.status(400).json({ error: 'Please select an image file to upload.' });
        return;
      }

      let imageUrl = `/uploads/${req.file.filename}`;
      let cldResult: CloudinaryUploadResult | null = null;

      if (isCloudinaryConfigured()) {
        try {
          const uploaded = await uploadToCloudinary(req.file.path, {
            folder: 'aahar_culinary_dishes',
            publicId: `dish-${Date.now()}-${path.parse(req.file.originalname).name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`,
          });
          if (uploaded) {
            imageUrl = uploaded.url;
            cldResult = uploaded;
          }
        } catch (uploadErr) {
          console.warn('[Cloudinary] Upload failed, falling back to local file storage:', uploadErr);
          imageUrl = `/uploads/${req.file.filename}`;
        }
      }

      const db = readDatabase();
      const logAction = cldResult
        ? `Uploaded dish photograph to Cloudinary CDN (${cldResult.publicId})`
        : 'Uploaded dish photograph locally';

      appendActivityLog(
        db,
        `${req.authUser?.name ?? 'Admin'} (Admin)`,
        logAction,
        req.file.originalname,
      );
      writeDatabase(db);

      void saveActivityLogToMongo({
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actor: `${req.authUser?.name ?? 'Admin'} (Admin)`,
        action: logAction,
        target: req.file.originalname,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        url: imageUrl,
        filename: req.file.filename,
        provider: cldResult ? 'cloudinary' : 'local',
        cloudinary: cldResult,
      });
    },
  );

  app.post('/api/menu', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body ?? {};
    const errors = validateDishInput({
      name: String(body.name ?? ''),
      description: String(body.description ?? ''),
      category: body.category,
      price: body.price,
      image: String(body.image ?? ''),
      availability: Boolean(body.availability ?? true),
      featured: Boolean(body.featured ?? false),
      pairingNote: body.pairingNote ? String(body.pairingNote) : undefined,
      prepTime: body.prepTime ? String(body.prepTime) : undefined,
      dietary: body.dietary || undefined,
      originNote: body.originNote ? String(body.originNote) : undefined,
    });

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const db = readDatabase();
    const slug = String(body.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32);
    const now = new Date().toISOString();

    const newItem: MenuItem = {
      id: `dish-${slug || 'special'}-${Date.now().toString().slice(-4)}`,
      name: String(body.name).trim(),
      description: String(body.description).trim(),
      category: body.category,
      price: Math.round(Number(body.price)),
      availability: Boolean(body.availability ?? true),
      image: String(body.image).trim(),
      featured: Boolean(body.featured ?? false),
      pairingNote: body.pairingNote ? String(body.pairingNote).trim() : undefined,
      prepTime: body.prepTime ? String(body.prepTime).trim() : '20 mins',
      dietary: body.dietary || undefined,
      originNote: body.originNote ? String(body.originNote).trim() : undefined,
      createdAt: now,
      updatedAt: now,
    };

    db.menu = [newItem, ...db.menu];
    const logMsg = 'Created menu dish';
    const logDetail = `${newItem.name} (₹${newItem.price})`;
    appendActivityLog(
      db,
      `${req.authUser?.name ?? 'Admin'} (Admin)`,
      logMsg,
      logDetail,
    );
    writeDatabase(db);
    void saveDishToMongo(newItem);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${req.authUser?.name ?? 'Admin'} (Admin)`,
      action: logMsg,
      target: logDetail,
      timestamp: now,
    });
    res.status(201).json({ item: newItem });
  });

  app.patch('/api/menu/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const index = db.menu.findIndex((item) => item.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }

    const current = db.menu[index];
    const body = req.body ?? {};
    const merged: MenuItem = {
      ...current,
      name: body.name !== undefined ? String(body.name).trim() : current.name,
      description:
        body.description !== undefined
          ? String(body.description).trim()
          : current.description,
      category: body.category ?? current.category,
      price:
        body.price !== undefined ? Math.round(Number(body.price)) : current.price,
      availability:
        body.availability !== undefined
          ? Boolean(body.availability)
          : current.availability,
      image: body.image !== undefined ? String(body.image).trim() : current.image,
      featured:
        body.featured !== undefined ? Boolean(body.featured) : current.featured,
      pairingNote:
        body.pairingNote !== undefined
          ? String(body.pairingNote).trim() || undefined
          : current.pairingNote,
      prepTime:
        body.prepTime !== undefined
          ? String(body.prepTime).trim() || undefined
          : current.prepTime,
      dietary:
        body.dietary !== undefined ? body.dietary || undefined : current.dietary,
      originNote:
        body.originNote !== undefined
          ? String(body.originNote).trim() || undefined
          : current.originNote,
      updatedAt: new Date().toISOString(),
    };

    const errors = validateDishInput({
      name: merged.name,
      description: merged.description,
      category: merged.category,
      price: merged.price,
      image: merged.image,
      availability: merged.availability,
      featured: merged.featured,
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    db.menu[index] = merged;
    const patchAction =
      body.availability !== undefined && Object.keys(body).length === 1
        ? `Set availability to ${merged.availability ? 'Available' : 'Seasonal Pause'}`
        : 'Updated dish details';

    appendActivityLog(
      db,
      `${req.authUser?.name ?? 'Admin'} (Admin)`,
      patchAction,
      merged.name,
    );
    writeDatabase(db);
    void saveDishToMongo(merged);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${req.authUser?.name ?? 'Admin'} (Admin)`,
      action: patchAction,
      target: merged.name,
      timestamp: new Date().toISOString(),
    });
    res.json({ item: merged });
  });

  app.delete('/api/menu/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const target = db.menu.find((item) => item.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }

    db.menu = db.menu.filter((item) => item.id !== req.params.id);
    appendActivityLog(
      db,
      `${req.authUser?.name ?? 'Admin'} (Admin)`,
      'Removed dish from menu',
      target.name,
    );
    writeDatabase(db);
    void deleteDishFromMongo(req.params.id);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${req.authUser?.name ?? 'Admin'} (Admin)`,
      action: 'Removed dish from menu',
      target: target.name,
      timestamp: new Date().toISOString(),
    });
    res.json({ deletedId: req.params.id });
  });

  // ---------------------------------------------------------------------------
  // Orders, Reservations, Reviews, Inquiries & Admin Console Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/orders', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    res.json({ orders: db.orders });
  });

  app.post('/api/orders', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const body = req.body ?? {};

    // Administrators run the kitchen console — they do not place guest orders.
    if (req.authUser?.role === 'Admin') {
      res.status(403).json({
        error:
          'Administrator accounts cannot place guest orders. Please sign in with a guest account to order.',
      });
      return;
    }

    const diningMode = body.diningMode ?? 'delivery';
    const paymentMethod = body.paymentMethod ?? 'cod';
    if (!isDiningMode(diningMode) || !isPaymentMethod(paymentMethod)) {
      res.status(400).json({ error: 'Choose a valid service and payment method.' });
      return;
    }

    const checkoutInput = {
      customerName: String(body.customerName ?? req.authUser?.name ?? ''),
      phone: String(body.phone ?? ''),
      diningMode,
      locationDetail: String(body.locationDetail ?? ''),
      paymentMethod,
      notes: String(body.notes ?? ''),
    };
    const checkoutErrors = validateCheckoutInput(checkoutInput);
    if (Object.keys(checkoutErrors).length > 0) {
      res.status(400).json({
        error: Object.values(checkoutErrors)[0],
        errors: checkoutErrors,
      });
      return;
    }

    const incomingItems = Array.isArray(body.items) ? body.items : [];
    if (incomingItems.length === 0) {
      res.status(400).json({ error: 'Cannot place an empty order.' });
      return;
    }

    const cartEntries: CartItem[] = [];
    for (const line of incomingItems) {
      const dish = db.menu.find((menuItem) => menuItem.id === String(line?.id ?? ''));
      const quantity = Number(line?.quantity);
      if (!dish || !dish.availability) {
        res.status(400).json({ error: 'One or more selected dishes are unavailable.' });
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        res.status(400).json({ error: `Choose a valid quantity for ${dish.name}.` });
        return;
      }
      cartEntries.push({
        item: dish,
        quantity,
        preparation: PREPARATION_STYLES.includes(line.preparation)
          ? line.preparation
          : "Chef's Standard",
      });
    }

    const tipPercent = Number(body.tipPercent ?? 0);
    if (!Number.isFinite(tipPercent) || tipPercent < 0 || tipPercent > 30) {
      res.status(400).json({ error: 'Tip percentage must be between 0 and 30.' });
      return;
    }
    const splitGuests = body.splitGuests === undefined ? 1 : Number(body.splitGuests);
    if (!Number.isInteger(splitGuests) || splitGuests < 1 || splitGuests > 12) {
      res.status(400).json({ error: 'Split guests must be between 1 and 12.' });
      return;
    }

    const computed = calculateOrderTotals(cartEntries, {
      privilegeCode: body.privilegeCode,
      tipPercent,
    });

    const authUser = req.authUser;
    const now = new Date().toISOString();
    const created: OrderRecord = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      orderNumber: generateOrderNumber(Date.now()),
      customerName: checkoutInput.customerName.trim(),
      userId: authUser?.id,
      phone: checkoutInput.phone.trim(),
      diningMode,
      locationDetail: checkoutInput.locationDetail.trim(),
      paymentMethod,
      notes: checkoutInput.notes.trim(),
      items: cartEntries.map((entry) => ({
        id: entry.item.id,
        name: entry.item.name,
        category: entry.item.category,
        price: entry.item.price,
        quantity: entry.quantity,
        image: entry.item.image,
        preparation: entry.preparation,
      })),
      subtotal: computed.subtotal,
      discountAmount: computed.discountAmount,
      privilegeCode: computed.appliedCode || undefined,
      gstAmount: computed.gstAmount,
      tipAmount: computed.tipAmount,
      total: computed.total,
      complimentaryBread: computed.complimentaryBreadUnlocked,
      splitGuests: splitGuests > 1 ? splitGuests : undefined,
      status: 'Order placed',
      stageTimestamps: {
        'Order placed': now,
      },
      updatedAt: now,
      createdAt: now,
    };

    db.orders = [created, ...db.orders];
    appendActivityLog(
      db,
      authUser ? `${authUser.name} (${authUser.role})` : `${created.customerName} (Guest)`,
      'Submitted culinary order',
      `Order #${created.orderNumber} (₹${created.total})`,
    );
    writeDatabase(db);

    // Persist to MongoDB if connected
    void saveOrderToMongo(created);

    // Order creation is visible only to staff; status is scoped to the guest's room.
    io.to('admin:orders').emit('order:created', { order: { id: created.id } });
    io.to(`order:${created.id}`).emit('order:status_updated', {
      order: toPublicOrderStatus(created),
    });

    res.status(201).json({ order: created });
  });

  app.patch('/api/orders/:id/status', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const index = db.orders.findIndex(
      (o) => o.id === req.params.id || o.orderNumber === req.params.id,
    );
    if (index === -1) {
      res.status(404).json({ error: 'Order ticket not found.' });
      return;
    }

    const current = db.orders[index];
    const requestedStatus = req.body?.status;
    if (requestedStatus !== undefined && !isOrderStage(requestedStatus)) {
      res.status(400).json({ error: 'Choose a valid order stage.' });
      return;
    }
    const nextStatus = isOrderStage(requestedStatus)
      ? requestedStatus
      : getNextKitchenStage(current.status);
    const now = new Date().toISOString();
    const previousStageTimestamps = Object.fromEntries(
      Object.entries(current.stageTimestamps ?? {}).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    );
    const stageTimestamps = {
      ...previousStageTimestamps,
      [nextStatus]: now,
    };

    const updated: OrderRecord = {
      ...current,
      status: nextStatus,
      stageTimestamps,
      updatedAt: now,
    };
    db.orders[index] = updated;

    const authUser = req.authUser;
    appendActivityLog(
      db,
      authUser ? `${authUser.name} (${authUser.role})` : 'Kitchen Pass',
      `Advanced order stage to "${nextStatus}"`,
      `Order #${current.orderNumber}`,
    );
    writeDatabase(db);

    // Save status and timestamps in MongoDB
    void updateOrderStatusInMongo(updated.id, nextStatus, stageTimestamps);

    // Real-time broadcast via Socket.IO
    const publicStatus = { order: toPublicOrderStatus(updated) };
    io.to('admin:orders').emit('order:status_updated', publicStatus);
    io.to(`order:${updated.id}`).emit('order:status_updated', publicStatus);

    res.json({ order: updated });
  });

  app.get('/api/orders/:id/track', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const found = db.orders.find(
      (o) => o.id === req.params.id || o.orderNumber === req.params.id,
    );
    if (!found) {
      res.status(404).json({ error: 'Order ticket not found.' });
      return;
    }
    if (!canAccessOrder(found, req.authUser!)) {
      res.status(404).json({ error: 'Order ticket not found.' });
      return;
    }
    res.json({ order: toPublicOrderStatus(found) });
  });

  // Public, PII-free projection used only to compute remaining seat
  // availability for the booking widget. Never includes guest name, phone,
  // email or reservation code — see "Table reservation privacy" fix.
  app.get('/api/reservations/availability', (_req, res) => {
    const db = readDatabase();
    const availability = db.reservations.map((r) => ({
      zoneId: r.zoneId,
      date: r.date,
      timeSlot: r.timeSlot,
      partySize: r.partySize,
      status: r.status,
    }));
    res.json({ reservations: availability });
  });

  // A signed-in guest's own reservations (for the Account page).
  app.get('/api/reservations/mine', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const authUser = req.authUser!;
    const mine = getReservationsForUser(db.reservations, authUser);
    res.json({ reservations: mine });
  });

  // Full reservation records (with guest PII) are an admin-only view.
  app.get('/api/reservations', requireAdmin, (_req, res) => {
    const db = readDatabase();
    res.json({ reservations: db.reservations });
  });

  app.post('/api/reservations', async (req, res) => {
    const db = readDatabase();
    const body = req.body ?? {};
    const zone = SEATING_ZONES.find((z) => z.id === body.zoneId);
    const authUser = await extractBearerUser(req);
    const created: ReservationRecord = {
      id: body.id || `res-${Date.now()}`,
      reservationCode:
        body.reservationCode || generateReservationCode(Date.now()),
      guestName: String(body.guestName ?? '').trim(),
      phone: String(body.phone ?? '').trim(),
      email: String(body.email ?? '').trim(),
      date: String(body.date ?? ''),
      dateLabel: String(body.dateLabel ?? ''),
      timeSlot: String(body.timeSlot ?? '7:30 PM'),
      zoneId: body.zoneId ?? 'velvet-room',
      zoneName: zone ? zone.name : 'Emerald Velvet Room',
      partySize: Math.max(1, Number(body.partySize) || 2),
      occasionNote: String(body.occasionNote ?? '').trim(),
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
      userId: authUser?.id,
    };

    db.reservations = [created, ...db.reservations];
    const resLogDetail = `${created.reservationCode} · ${created.zoneName} (${created.partySize} guests)`;
    appendActivityLog(
      db,
      `${created.guestName} (Guest)`,
      'Confirmed table reservation',
      resLogDetail,
    );
    writeDatabase(db);
    void saveReservationToMongo(created);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${created.guestName} (Guest)`,
      action: 'Confirmed table reservation',
      target: resLogDetail,
      timestamp: created.createdAt,
    });
    res.status(201).json({ reservation: created });
  });

  app.delete('/api/reservations/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const target = db.reservations.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    const authUser = req.authUser!;
    if (!canManageReservation(target, authUser)) {
      res.status(403).json({
        error: 'You can only release your own table reservations.',
      });
      return;
    }

    db.reservations = db.reservations.filter((r) => r.id !== req.params.id);
    const actor = `${authUser.name} (${authUser.role})`;
    const actionTarget = `${target.reservationCode} · ${target.zoneName}`;
    appendActivityLog(
      db,
      actor,
      'Released table reservation',
      actionTarget,
    );
    writeDatabase(db);
    void cancelReservationInMongo(req.params.id);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor,
      action: 'Released table reservation',
      target: actionTarget,
      timestamp: new Date().toISOString(),
    });
    res.json({ deletedId: req.params.id });
  });

  app.get('/api/reviews', (_req, res) => {
    const db = readDatabase();
    res.json({ reviews: db.reviews });
  });

  app.post('/api/reviews', (req, res) => {
    const db = readDatabase();
    const body = req.body ?? {};
    const matchedDish = db.menu.find((d) => d.id === body.dishId);
    const created: GuestReview = {
      id: body.id || `rev-${Date.now()}`,
      dishId: String(body.dishId || 'general'),
      dishName: matchedDish ? matchedDish.name : 'Evening Dining Experience',
      guestName: String(body.guestName ?? '').trim(),
      neighborhood: String(body.neighborhood ?? 'Kolkata').trim() || 'Kolkata',
      rating: Math.max(1, Math.min(5, Number(body.rating) || 5)),
      title: String(body.title ?? '').trim(),
      comment: String(body.comment ?? '').trim(),
      visitContext:
        String(body.visitContext ?? 'Dinner Service').trim() || 'Dinner Service',
      createdAt: new Date().toISOString(),
    };
    db.reviews = [created, ...db.reviews];
    appendActivityLog(
      db,
      `${created.guestName} (Guest)`,
      `Submitted ${created.rating}-star review`,
      created.dishName,
    );
    writeDatabase(db);
    void saveReviewToMongo(created);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${created.guestName} (Guest)`,
      action: `Submitted ${created.rating}-star review`,
      target: created.dishName,
      timestamp: created.createdAt,
    });
    res.status(201).json({ review: created });
  });

  app.delete('/api/reviews/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDatabase();
    const target = db.reviews.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
    appendActivityLog(
      db,
      `${req.authUser?.name ?? 'Admin'} (Admin)`,
      'Moderated guest review',
      `${target.title} by ${target.guestName}`,
    );
    writeDatabase(db);
    res.json({ deletedId: req.params.id });
  });

  app.get('/api/inquiries', requireAdmin, (_req, res) => {
    const db = readDatabase();
    res.json({ inquiries: db.inquiries });
  });

  app.post('/api/inquiries', (req, res) => {
    const db = readDatabase();
    const body = req.body ?? {};
    const inquiryInput = {
      name: String(body.name ?? ''),
      email: String(body.email ?? ''),
      partySize: String(body.partySize ?? ''),
      message: String(body.message ?? ''),
    };
    const errors = validateContactForm(inquiryInput);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        error: Object.values(errors)[0],
        errors,
      });
      return;
    }

    const created: PrivateInquiryRecord = {
      id: `inq-${Date.now()}`,
      name: inquiryInput.name.trim(),
      email: inquiryInput.email.trim(),
      partySize: inquiryInput.partySize.trim(),
      message: inquiryInput.message.trim(),
      createdAt: new Date().toISOString(),
    };
    db.inquiries = [created, ...db.inquiries];
    const inqTarget = created.partySize ? `${created.partySize} guests` : created.email;
    appendActivityLog(
      db,
      `${created.name} (Guest)`,
      'Sent private dining inquiry',
      inqTarget,
    );
    writeDatabase(db);
    void saveInquiryToMongo(created);
    void saveActivityLogToMongo({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: `${created.name} (Guest)`,
      action: 'Sent private dining inquiry',
      target: inqTarget,
      timestamp: created.createdAt,
    });
    res.status(201).json({ inquiry: created });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = readDatabase();
    const metrics = computeAdminMetrics({
      menu: db.menu,
      orders: db.orders,
      reservations: db.reservations,
      reviews: db.reviews,
      inquiries: db.inquiries,
    });
    res.json({
      metrics,
      activityLogs: db.activityLogs,
      orders: db.orders,
      reservations: db.reservations,
      inquiries: db.inquiries,
      reviews: db.reviews,
      menu: db.menu,
    });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving: Vite Middleware in Dev, Dist Static in Production
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AAHAR SaaS full-stack server running on http://0.0.0.0:${PORT} (Express + Socket.IO)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AAHAR server:', err);
  process.exit(1);
});
