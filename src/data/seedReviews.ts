import type { GuestReview } from '../types/index.ts';

export const SEED_REVIEWS: GuestReview[] = [
  {
    id: 'rev-1',
    dishId: 'dish-miyazaki-wagyu',
    dishName: 'A5 Miyazaki Wagyu Ribeye',
    guestName: 'Soumyajit Mukherjee',
    neighborhood: 'Ballygunge, Kolkata',
    rating: 5,
    title: 'Extraordinary sear and calm dining pacing',
    comment:
      'The binchotan crust on the Miyazaki ribeye and the Madeira jus felt worthy of a Michelin dining room, while our table never felt rushed.',
    visitContext: 'Evening Tasting',
    createdAt: '2026-11-12T19:45:00.000Z',
  },
  {
    id: 'rev-2',
    dishId: 'dish-saffron-scallops',
    dishName: 'Pan-Seared Sea Scallops',
    guestName: 'Rituparna Banerjee',
    neighborhood: 'Salt Lake Sector II',
    rating: 5,
    title: 'Delicate Hokkaido scallops & thoughtful pairing',
    comment:
      'Toasted hazelnut butter lifted the cauliflower purée effortlessly. Having the East Kolkata kitchen deliver such consistent plating is a gift.',
    visitContext: 'Weekend Dinner',
    createdAt: '2026-11-10T20:15:00.000Z',
  },
  {
    id: 'rev-3',
    dishId: 'dish-truffle-tagliolini',
    dishName: 'Black Truffle Tajarin Tagliolini',
    guestName: 'Vikramaditya Roy',
    neighborhood: 'Alipore, Kolkata',
    rating: 5,
    title: 'Silky forty-yolk pasta ribbons',
    comment:
      'Hand-cut tagliolini arrived glistening with cultured butter and fragrant winter truffle. Even our takeaway order stayed warm and neatly packaged.',
    visitContext: 'Takeaway Order',
    createdAt: '2026-11-08T21:00:00.000Z',
  },
  {
    id: 'rev-4',
    dishId: 'dish-pistachio-tart',
    dishName: 'Bronte Pistachio & Yuzu Tart',
    guestName: 'Nandini Sen',
    neighborhood: 'Park Street, Kolkata',
    rating: 4,
    title: 'Crisp patisserie with bright citrus balance',
    comment:
      'The yuzu curd cuts cleanly through the rich pistachio praline, and the botanical negroni was balanced without excessive sweetness.',
    visitContext: 'Private Dining Suite',
    createdAt: '2026-11-05T18:30:00.000Z',
  },
];
