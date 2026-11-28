import { MongoClient, type Db } from 'mongodb';
import type {
  ActivityLog,
  GuestReview,
  MenuItem,
  OrderRecord,
  PrivateInquiryRecord,
  ReservationRecord,
} from '../src/types/index.ts';
import type { StoredUser } from './storage.ts';

let client: MongoClient | null = null;
let database: Db | null = null;
let isConnected = false;
let connectionAttempted = false;

const MONGODB_URI = process.env.MONGODB_URI?.trim();
const DB_NAME = process.env.MONGODB_DB_NAME?.trim() || 'aahar_dining';

export interface AuthLogEvent {
  eventType: 'signup' | 'guest_login' | 'staff_login' | 'failed_login';
  email: string;
  name?: string;
  role?: string;
  userId?: string;
  success: boolean;
  reason?: string;
  ip?: string;
  userAgent?: string;
  timestamp?: string;
}

export async function initMongo(): Promise<Db | null> {
  if (database && isConnected) return database;
  if (!MONGODB_URI) {
    if (!connectionAttempted) {
      console.log('[MongoDB] MONGODB_URI not configured. Operating in resilient local storage mode with full MongoDB document schema synchronization.');
      connectionAttempted = true;
    }
    return null;
  }

  try {
    client = new MongoClient(MONGODB_URI, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 5000,
    });
    await client.connect();
    database = client.db(DB_NAME);
    isConnected = true;
    console.log(`[MongoDB] Connected successfully to database: "${DB_NAME}". All user signups, logins, orders, and reservations will persist in MongoDB.`);

    // Initialize Collections and Indexes
    const usersCol = database.collection('users');
    await usersCol.createIndex({ email: 1 }, { unique: true, background: true });
    await usersCol.createIndex({ id: 1 }, { unique: true, background: true });
    await usersCol.createIndex({ role: 1 }, { background: true });

    const authLogsCol = database.collection('auth_logs');
    await authLogsCol.createIndex({ timestamp: -1 }, { background: true });
    await authLogsCol.createIndex({ email: 1 }, { background: true });
    await authLogsCol.createIndex({ eventType: 1 }, { background: true });

    const ordersCol = database.collection('orders');
    await ordersCol.createIndex({ id: 1 }, { unique: true, background: true });
    await ordersCol.createIndex({ orderNumber: 1 }, { background: true });
    await ordersCol.createIndex({ status: 1 }, { background: true });

    const reservationsCol = database.collection('reservations');
    await reservationsCol.createIndex({ id: 1 }, { unique: true, background: true });
    await reservationsCol.createIndex({ date: 1 }, { background: true });

    const menuCol = database.collection('menu');
    await menuCol.createIndex({ id: 1 }, { unique: true, background: true });

    const activityCol = database.collection('activity_logs');
    await activityCol.createIndex({ timestamp: -1 }, { background: true });

    return database;
  } catch {
    isConnected = false;
    console.warn(
      '[MongoDB] Could not establish connection. Check MONGODB_URI and network access. Falling back to file store.',
    );
    return null;
  } finally {
    connectionAttempted = true;
  }
}

export function getMongoStatus(): {
  connected: boolean;
  uriConfigured: boolean;
  databaseName: string | null;
} {
  return {
    connected: isConnected,
    uriConfigured: Boolean(MONGODB_URI),
    databaseName: isConnected ? DB_NAME : null,
  };
}

// -----------------------------------------------------------------------------
// USER & AUTH OPERATIONS
// -----------------------------------------------------------------------------

/**
 * Ensures seed users exist in MongoDB on boot
 */
export async function syncSeedUsersToMongo(seedUsers: StoredUser[]): Promise<void> {
  try {
    const db = await initMongo();
    if (!db) return;

    const collection = db.collection<StoredUser>('users');
    for (const user of seedUsers) {
      await collection.updateOne(
        { email: user.email.toLowerCase() },
        {
          $setOnInsert: {
            ...user,
            _id: user.id as unknown as undefined,
            email: user.email.toLowerCase(),
            createdAt: user.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        { upsert: true },
      );
    }
  } catch (err) {
    console.warn('[MongoDB] Seed users sync failed:', err);
  }
}

/**
 * Saves a new user or updates existing user in MongoDB
 */
export async function saveUserToMongo(user: StoredUser): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('users');
    const doc = {
      ...user,
      _id: user.id,
      email: user.email.toLowerCase(),
      updatedAt: new Date().toISOString(),
    };

    await collection.updateOne(
      { email: user.email.toLowerCase() },
      { $set: doc },
      { upsert: true },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to write user to MongoDB:', err);
    return false;
  }
}

/**
 * Finds user in MongoDB by email
 */
export async function findUserInMongoByEmail(email: string): Promise<StoredUser | null> {
  try {
    const db = await initMongo();
    if (!db) return null;

    const collection = db.collection<StoredUser>('users');
    return await collection.findOne({ email: email.trim().toLowerCase() });
  } catch (err) {
    console.warn('[MongoDB] Failed to query user by email in MongoDB:', err);
    return null;
  }
}

/**
 * Finds user in MongoDB by id
 */
export async function findUserInMongoById(id: string): Promise<StoredUser | null> {
  try {
    const db = await initMongo();
    if (!db) return null;

    const collection = db.collection<StoredUser>('users');
    return await collection.findOne({ id });
  } catch (err) {
    console.warn('[MongoDB] Failed to query user by id in MongoDB:', err);
    return null;
  }
}

/**
 * Records user login timestamp and metadata in MongoDB
 */
export async function recordUserLoginInMongo(
  userId: string,
  metadata: { ip?: string; userAgent?: string } = {},
): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('users');
    const now = new Date().toISOString();
    await collection.updateOne(
      { id: userId },
      {
        $set: {
          lastLoginAt: now,
          lastLoginIp: metadata.ip,
          lastLoginUserAgent: metadata.userAgent,
          updatedAt: now,
        },
      },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to record user login in MongoDB:', err);
    return false;
  }
}

/**
 * Logs authentication events (signups, guest logins, staff logins, failures)
 */
export async function logAuthEventToMongo(event: AuthLogEvent): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('auth_logs');
    const doc = {
      ...event,
      email: event.email.toLowerCase(),
      timestamp: event.timestamp || new Date().toISOString(),
    };

    await collection.insertOne(doc);
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to log auth event to MongoDB:', err);
    return false;
  }
}

/**
 * Gets all users from MongoDB
 */
export async function getUsersFromMongo(): Promise<StoredUser[]> {
  try {
    const db = await initMongo();
    if (!db) return [];

    const collection = db.collection<StoredUser>('users');
    return await collection.find({}).toArray();
  } catch (err) {
    console.warn('[MongoDB] Failed to fetch users from MongoDB:', err);
    return [];
  }
}

// -----------------------------------------------------------------------------
// ORDER OPERATIONS
// -----------------------------------------------------------------------------

export async function saveOrderToMongo(order: OrderRecord): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('orders');
    const doc = {
      ...order,
      _id: order.id,
      stageTimestamps: order.stageTimestamps || {
        'Order placed': order.createdAt || new Date().toISOString(),
      },
      updatedAt: order.updatedAt || new Date().toISOString(),
    };

    await collection.updateOne(
      { id: order.id },
      { $set: doc },
      { upsert: true },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to write order to MongoDB:', err);
    return false;
  }
}

export async function updateOrderStatusInMongo(
  orderId: string,
  status: string,
  stageTimestamps: Record<string, string>,
): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('orders');
    const now = new Date().toISOString();
    await collection.updateOne(
      { $or: [{ id: orderId }, { orderNumber: orderId }] },
      {
        $set: {
          status,
          stageTimestamps,
          updatedAt: now,
        },
      },
      { upsert: false },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to update order status in MongoDB:', err);
    return false;
  }
}

export async function getOrderFromMongo(orderId: string): Promise<OrderRecord | null> {
  try {
    const db = await initMongo();
    if (!db) return null;

    const collection = db.collection<OrderRecord>('orders');
    return await collection.findOne({
      $or: [{ id: orderId }, { orderNumber: orderId }],
    });
  } catch (err) {
    console.warn('[MongoDB] Failed to fetch order from MongoDB:', err);
    return null;
  }
}

export async function getOrdersFromMongo(): Promise<OrderRecord[]> {
  try {
    const db = await initMongo();
    if (!db) return [];

    const collection = db.collection<OrderRecord>('orders');
    return await collection.find({}).sort({ createdAt: -1 }).toArray();
  } catch (err) {
    console.warn('[MongoDB] Failed to fetch orders from MongoDB:', err);
    return [];
  }
}

// -----------------------------------------------------------------------------
// RESERVATIONS & INQUIRIES & REVIEWS
// -----------------------------------------------------------------------------

export async function saveReservationToMongo(reservation: ReservationRecord): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('reservations');
    const doc = {
      ...reservation,
      _id: reservation.id,
      updatedAt: new Date().toISOString(),
    };

    await collection.updateOne(
      { id: reservation.id },
      { $set: doc },
      { upsert: true },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to save reservation to MongoDB:', err);
    return false;
  }
}

export async function cancelReservationInMongo(reservationId: string): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('reservations');
    await collection.deleteOne({ id: reservationId });
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to delete reservation from MongoDB:', err);
    return false;
  }
}

export async function getReservationsFromMongo(): Promise<ReservationRecord[]> {
  try {
    const db = await initMongo();
    if (!db) return [];

    const collection = db.collection<ReservationRecord>('reservations');
    return await collection.find({}).sort({ date: 1, timeSlot: 1 }).toArray();
  } catch (err) {
    console.warn('[MongoDB] Failed to fetch reservations from MongoDB:', err);
    return [];
  }
}

export async function saveReviewToMongo(review: GuestReview): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('reviews');
    await collection.updateOne(
      { id: review.id },
      { $set: { ...review, _id: review.id } },
      { upsert: true },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to save review to MongoDB:', err);
    return false;
  }
}

export async function saveInquiryToMongo(inquiry: PrivateInquiryRecord): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('inquiries');
    await collection.updateOne(
      { id: inquiry.id },
      { $set: { ...inquiry, _id: inquiry.id } },
      { upsert: true },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to save inquiry to MongoDB:', err);
    return false;
  }
}

export async function saveActivityLogToMongo(log: ActivityLog): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('activity_logs');
    await collection.updateOne({ id: log.id }, { $set: log }, { upsert: true });
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to write activity log to MongoDB:', err);
    return false;
  }
}

export async function saveDishToMongo(dish: MenuItem): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('menu');
    await collection.updateOne(
      { id: dish.id },
      { $set: { ...dish, _id: dish.id } },
      { upsert: true },
    );
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to save dish to MongoDB:', err);
    return false;
  }
}

export async function deleteDishFromMongo(dishId: string): Promise<boolean> {
  try {
    const db = await initMongo();
    if (!db) return false;

    const collection = db.collection('menu');
    await collection.deleteOne({ id: dishId });
    return true;
  } catch (err) {
    console.warn('[MongoDB] Failed to delete dish from MongoDB:', err);
    return false;
  }
}
