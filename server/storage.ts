import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { SEED_MENU_ITEMS } from '../src/data/seedCatalog.ts';
import { SEED_REVIEWS } from '../src/data/seedReviews.ts';
import type {
  ActivityLog,
  GuestReview,
  MenuItem,
  OrderRecord,
  PrivateInquiryRecord,
  ReservationRecord,
  User,
  UserRole,
} from '../src/types/index.ts';

export interface StoredUser extends User {
  passwordHash: string;
}

export interface PersistentDatabase {
  users: StoredUser[];
  menu: MenuItem[];
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  reviews: GuestReview[];
  inquiries: PrivateInquiryRecord[];
  activityLogs: ActivityLog[];
}

function hasCompleteDatabase(
  database: Partial<PersistentDatabase>,
): database is PersistentDatabase {
  return (
    Array.isArray(database.users) &&
    Array.isArray(database.menu) &&
    Array.isArray(database.orders) &&
    Array.isArray(database.reservations) &&
    Array.isArray(database.reviews) &&
    Array.isArray(database.inquiries) &&
    Array.isArray(database.activityLogs)
  );
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function buildInitialSeedStore(): PersistentDatabase {
  const now = new Date().toISOString();
  const initialUsers: StoredUser[] =
    process.env.NODE_ENV === 'production'
      ? (() => {
          const adminEmail = process.env.ADMIN_EMAIL?.trim();
          const adminPassword = process.env.ADMIN_PASSWORD;
          if (!adminEmail || !adminEmail.includes('@') || !adminPassword || adminPassword.length < 12) {
            throw new Error(
              'Production requires ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.',
            );
          }
          return [
            {
              id: 'usr-admin-bootstrap',
              name: process.env.ADMIN_NAME?.trim() || 'Restaurant Administrator',
              email: adminEmail,
              role: 'Admin',
              passwordHash: bcrypt.hashSync(adminPassword, 10),
              createdAt: now,
            },
          ];
        })()
      : (() => {
          const adminPasswordHash = bcrypt.hashSync('TastyAdmin#2026', 10);
          const guestPasswordHash = bcrypt.hashSync('GuestDining#2026', 10);
          return [
            {
              id: 'usr-admin-chef',
              name: 'Chef Soumya Sen',
              email: 'chef@aahar.dining',
              role: 'Admin' as const,
              passwordHash: adminPasswordHash,
              createdAt: '2026-01-10T10:00:00Z',
            },
            {
              id: 'usr-admin-chef-legacy',
              name: 'Chef Soumya Sen',
              email: 'chef@tastybites.dining',
              role: 'Admin' as const,
              passwordHash: adminPasswordHash,
              createdAt: '2026-01-10T10:00:00Z',
            },
            {
              id: 'usr-guest-ananya',
              name: 'Ananya Chatterjee',
              email: 'guest@aahar.dining',
              role: 'User' as const,
              passwordHash: guestPasswordHash,
              createdAt: '2026-06-14T15:30:00Z',
            },
            {
              id: 'usr-guest-legacy',
              name: 'Ananya Chatterjee',
              email: 'guest@tastybites.dining',
              role: 'User' as const,
              passwordHash: guestPasswordHash,
              createdAt: '2026-06-14T15:30:00Z',
            },
          ];
        })();

  const initialOrders: OrderRecord[] = [
    {
      id: 'ord-seed-1042',
      orderNumber: 'TB-1042',
      customerName: 'Ananya Chatterjee',
      phone: '+91 98300 41209',
      diningMode: 'delivery',
      locationDetail: '42B Ballygunge Circular Road, Kolkata 700019',
      paymentMethod: 'upi',
      notes: 'Please include extra sourdough slices if available.',
      items: [
        {
          id: 'dish-miyazaki-wagyu',
          name: 'A5 Miyazaki Wagyu Ribeye',
          category: 'Main Course',
          price: 3850,
          quantity: 1,
          image: '/src/assets/images/dish_truffle_wagyu_1794999618711.jpg',
          preparation: "Chef's Standard",
        },
        {
          id: 'dish-pistachio-tart',
          name: 'Bronte Pistachio & Yuzu Tart',
          category: 'Dessert & Beverage',
          price: 750,
          quantity: 1,
          image: '/src/assets/images/dish_pistachio_tart_1794999619506.jpg',
          preparation: "Chef's Standard",
        },
      ],
      subtotal: 4600,
      discountAmount: 460,
      privilegeCode: 'EASTKOLKATA10',
      gstAmount: 207,
      tipAmount: 414,
      total: 4761,
      complimentaryBread: true,
      splitGuests: 2,
      status: 'Hearth & Plating',
      createdAt: '2026-11-19T13:15:00Z',
    },
    {
      id: 'ord-seed-1041',
      orderNumber: 'TB-1041',
      customerName: 'Debashish Bose',
      phone: '+91 98311 77420',
      diningMode: 'dine-in',
      locationDetail: 'Tonight 8:00 PM · 2 Guests',
      paymentMethod: 'card-at-venue',
      notes: 'Anniversary corner table',
      items: [
        {
          id: 'dish-saffron-scallops',
          name: 'Pan-Seared Sea Scallops',
          category: 'Seafood',
          price: 1850,
          quantity: 2,
          image: '/src/assets/images/dish_saffron_scallops_1794999619408.jpg',
          preparation: 'Light & Delicate',
        },
      ],
      subtotal: 3700,
      discountAmount: 0,
      gstAmount: 185,
      tipAmount: 0,
      total: 3885,
      complimentaryBread: true,
      status: 'Confirmed · Preparing',
      createdAt: '2026-11-19T12:40:00Z',
    },
  ];

  const todayDate = new Date();
  const nextServiceDate = new Date(todayDate);
  if (nextServiceDate.getDay() === 1) {
    nextServiceDate.setDate(nextServiceDate.getDate() + 1);
  }
  const isoDay = nextServiceDate.toISOString().slice(0, 10);
  const labelDay = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(nextServiceDate);

  const initialReservations: ReservationRecord[] = [
    {
      id: 'res-seed-201',
      reservationCode: 'TB-RES-2041',
      guestName: 'Ananya Chatterjee',
      phone: '+91 98300 41209',
      email: 'guest@tastybites.dining',
      date: isoDay,
      dateLabel: labelDay,
      timeSlot: '7:30 PM',
      zoneId: 'velvet-room',
      zoneName: 'Emerald Velvet Room',
      partySize: 2,
      occasionNote: 'Window banquette preferred',
      status: 'Confirmed',
      createdAt: '2026-11-19T11:00:00Z',
    },
    {
      id: 'res-seed-202',
      reservationCode: 'TB-RES-2042',
      guestName: 'Rohan Sen',
      phone: '+91 98744 20192',
      email: 'rohan.sen@example.com',
      date: isoDay,
      dateLabel: labelDay,
      timeSlot: '8:30 PM',
      zoneId: 'hearth-counter',
      zoneName: "Chef's Hearth Counter",
      partySize: 2,
      occasionNote: 'Tasting menu focus',
      status: 'Confirmed',
      createdAt: '2026-11-19T11:30:00Z',
    },
  ];

  const initialInquiries: PrivateInquiryRecord[] = [
    {
      id: 'inq-seed-1',
      name: 'Indrani Roy',
      email: 'indrani.roy@example.com',
      partySize: '8',
      message:
        'Interested in reserving the Private Tasting Alcove for a family milestone dinner next Saturday evening with botanical zero-proof pairings.',
      createdAt: '2026-11-18T17:45:00Z',
    },
  ];

  const initialActivity: ActivityLog[] = [
    {
      id: 'act-1',
      action: 'Published evening repertoire (21 courses)',
      actor: 'Chef Soumya Sen (Admin)',
      target: 'Catalog Storefront',
      timestamp: now,
    },
    {
      id: 'act-2',
      action: 'Moved order ticket TB-1042 to Hearth & Plating',
      actor: 'Chef Soumya Sen (Admin)',
      target: 'Order #TB-1042',
      timestamp: '2026-11-19T13:22:00Z',
    },
    {
      id: 'act-3',
      action: 'Logged table reservation TB-RES-2041',
      actor: 'Ananya Chatterjee (Guest)',
      target: 'Emerald Velvet Room (2 Guests)',
      timestamp: '2026-11-19T11:00:00Z',
    },
  ];

  return {
    users: initialUsers,
    menu: SEED_MENU_ITEMS.map((item) => ({ ...item })),
    orders: initialOrders,
    reservations: initialReservations,
    reviews: SEED_REVIEWS.map((rev) => ({ ...rev })),
    inquiries: initialInquiries,
    activityLogs: initialActivity,
  };
}

export function readDatabase(): PersistentDatabase {
  ensureDirectories();
  if (!fs.existsSync(STORE_FILE)) {
    const seeded = buildInitialSeedStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistentDatabase>;
    if (hasCompleteDatabase(parsed)) {
      return parsed;
    }

    const seeded = buildInitialSeedStore();
    const recovered = {
      users: Array.isArray(parsed.users) ? parsed.users : seeded.users,
      menu: Array.isArray(parsed.menu) ? parsed.menu : seeded.menu,
      orders: Array.isArray(parsed.orders) ? parsed.orders : seeded.orders,
      reservations: Array.isArray(parsed.reservations)
        ? parsed.reservations
        : seeded.reservations,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : seeded.reviews,
      inquiries: Array.isArray(parsed.inquiries)
        ? parsed.inquiries
        : seeded.inquiries,
      activityLogs: Array.isArray(parsed.activityLogs)
        ? parsed.activityLogs
        : seeded.activityLogs,
    };
    writeDatabase(recovered);
    return recovered;
  } catch (error) {
    throw new Error(
      `Could not read the local database at "${STORE_FILE}". Restore a valid backup before retrying.`,
      { cause: error },
    );
  }
}

export function writeDatabase(db: PersistentDatabase): void {
  ensureDirectories();
  fs.writeFileSync(STORE_FILE, JSON.stringify(db, null, 2), 'utf8');
}

export function appendActivityLog(
  db: PersistentDatabase,
  actor: string,
  action: string,
  target: string,
): void {
  const entry: ActivityLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    action,
    target,
    timestamp: new Date().toISOString(),
  };
  db.activityLogs = [entry, ...db.activityLogs].slice(0, 60);
}

export function toPublicUser(user: StoredUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    updatedAt: user.updatedAt,
  };
}
