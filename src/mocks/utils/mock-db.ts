export type SellerUser = {
  id: string; firstName: string; lastName: string; email: string; phone: string | null;
  role: 'seller'; status: string; avatarUrl: string | null; emailVerified: boolean; phoneVerified: boolean;
  createdAt: string; updatedAt: string; lastLoginAt: string | null; password: string;
};

export const db: any = {
  users: [] as any[],
  stores: [] as any[],
  products: [] as any[],
  categories: [] as any[],
  orders: [] as any[],
  notifications: [] as any[],
  sessions: [] as any[],
};

export const currentUserId = { value: 'seller-1' };

export function resetSellerDb() {
  db.users = []; db.stores = []; db.products = []; db.categories = [];
  db.orders = []; db.notifications = []; db.sessions = [];

  const seller: any = {
    id: 'seller-1', firstName: 'Solo', lastName: 'Seller', email: 'seller@example.test',
    phone: '+261341111111', role: 'seller', status: 'active', avatarUrl: null,
    emailVerified: true, phoneVerified: true, createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(), lastLoginAt: new Date().toISOString(), password: 'password',
  };
  db.users.push(seller);
  currentUserId.value = 'seller-1';

  const store: any = {
    id: 'store-1', name: 'Madagascar Crafts', slug: 'madagascar-crafts', logoUrl: '', coverUrl: '',
    verified: true, rating: 4.7, reviewsCount: 120, productsCount: 2, location: 'Antananarivo',
    joinedYear: '2024', followersCount: 50, description: 'Handmade crafts.', isOpen: true, sellerId: 'seller-1',
  };
  db.stores.push(store);

  const cat1: any = { id: 'cat-1', name: 'Crafts', count: 2 };
  const cat2: any = { id: 'cat-2', name: 'Food', count: 1 };
  db.categories.push(cat1, cat2);

  const p1: any = {
    id: 'product-1', name: 'Wicker Basket', brand: 'Nova', price: 2500, rating: 4.5, reviewsCount: 10,
    storeId: 'store-1', storeName: 'Madagascar Crafts', categoryId: 'cat-1', categoryName: 'Crafts',
    images: [], stock: 20, tags: ['craft'], description: 'A basket.', specs: {}, variants: [],
    status: 'active', sku: 'WB-1',
  };
  const p2: any = {
    id: 'product-2', name: 'Vanilla Pods', brand: 'Nova', price: 15000, rating: 4.8, reviewsCount: 5,
    storeId: 'store-1', storeName: 'Madagascar Crafts', categoryId: 'cat-2', categoryName: 'Food',
    images: [], stock: 50, tags: ['vanilla'], description: 'Vanilla.', specs: {}, variants: [],
    status: 'active', sku: 'VP-1',
  };
  db.products.push(p1, p2);

  const order: any = {
    id: 'order-1', status: 'pending', buyerId: 'buyer-1', items: [
      { productId: 'product-1', productName: 'Wicker Basket', image: '', price: 2500, qty: 2, sellerName: 'Madagascar Crafts' },
    ],
    subtotal: 5000, deliveryFee: 2000, total: 7000, createdAt: new Date().toISOString(),
  };
  db.orders.push(order);

  db.notifications = [];
  db.sessions = [];
}

resetSellerDb();
