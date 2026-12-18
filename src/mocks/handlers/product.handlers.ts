import { API_ORIGIN } from '../utils/api';
import { http, HttpResponse } from 'msw';
import { db } from '../utils/mock-db';
import { notFound, parsePage, paginate } from '../utils/responses';

export const productHandlers = [
  http.get(`${API_ORIGIN}/seller/stores`, () => HttpResponse.json(db.stores)),
  http.get(`${API_ORIGIN}/seller/products`, ({ request }) => {
    const url = new URL(request.url);
    const { page, limit } = parsePage(url);
    const storeId = url.searchParams.get('storeId');
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search');
    const categoryId = url.searchParams.get('categoryId');
    let items = [...db.products];
    if (storeId) items = items.filter((p: any) => p.storeId === storeId);
    if (status) items = items.filter((p: any) => p.status === status);
    if (search) items = items.filter((p: any) => p.name.toLowerCase().includes(search.toLowerCase()));
    if (categoryId) items = items.filter((p: any) => p.categoryId === categoryId);
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const data = items.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({ data, meta: { page, limit, total, totalPages } });
  }),
  http.get(`${API_ORIGIN}/seller/products/:id`, ({ params }) => {
    const p = db.products.find((x: any) => x.id === params.id);
    if (!p) return notFound();
    return HttpResponse.json(p);
  }),
  http.post(`${API_ORIGIN}/seller/products`, async ({ request }) => {
    const body = (await request.json()) as any;
    const p = { id: `product-${Date.now()}`, status: 'draft', ...body, storeName: db.stores.find((s: any) => s.id === body.storeId)?.name ?? '' };
    db.products.push(p);
    return HttpResponse.json(p, { status: 201 });
  }),
  http.put(`${API_ORIGIN}/seller/products/:id`, async ({ params, request }) => {
    const body = (await request.json()) as any;
    const idx = db.products.findIndex((x: any) => x.id === params.id);
    if (idx < 0) return notFound();
    db.products[idx] = { ...db.products[idx], ...body };
    return HttpResponse.json(db.products[idx]);
  }),
  http.delete(`${API_ORIGIN}/seller/products/:id`, ({ params }) => {
    db.products = db.products.filter((x: any) => x.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${API_ORIGIN}/seller/products/:id/submit-review`, ({ params }) => {
    const p = db.products.find((x: any) => x.id === params.id);
    if (!p) return notFound();
    p.status = 'pending_review';
    return HttpResponse.json(p);
  }),

  http.get(`${API_ORIGIN}/categories`, () => HttpResponse.json(db.categories)),
  http.get(`${API_ORIGIN}/categories/:id`, ({ params }) => {
    const c = db.categories.find((x: any) => x.id === params.id);
    if (!c) return notFound();
    return HttpResponse.json({ ...c, products: db.products.filter((p: any) => p.categoryId === c.id) });
  }),

  http.get(`${API_ORIGIN}/seller/dashboard`, () => {
    const recentOrders = (db.orders || []).slice(0, 6);
    const topProducts = (db.products || []).slice(0, 5).map((p: any) => ({ ...p, units: 10 + (p.id.length % 20), revenue: p.price * 10, growth: 5 }));
    const revenueSeries = ['Jan','Feb','Mar','Apr','May','Jun'].map((m, i) => ({ month: m, revenue: 100000 + i * 25000, orders: 5 + i * 3 }));
    return HttpResponse.json({
      metrics: { customer: 120, revenue: 500000, orders: db.orders.length, products: db.products.length, lowStock: 3, revenueChangePct: 12, ordersChangePct: 8, customerChangePct: 5, productsChangePct: 2, lowStockChangePct: -1 },
      revenueSeries,
      recentOrders,
      topProducts,
    });
  }),

  http.get(`${API_ORIGIN}/seller/reviews`, ({ request }) => {
    const url = new URL(request.url);
    const { page, limit } = parsePage(url);
    const storeId = url.searchParams.get('storeId');
    const items = (db.products || []).slice(0, 8).map((p: any, i: number) => ({
      id: `review-${i + 1}`, storeId: storeId || p.storeId, productId: p.id, productName: p.name,
      customerId: `buyer-${i + 1}`, customerName: `Buyer ${i + 1}`,
      rating: 4 + (i % 2), comment: 'Great product!', date: new Date().toISOString(),
      replied: false, reply: null, replyDate: '', status: 'published',
    }));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const data = items.slice((page - 1) * limit, page * limit);
    const breakdown: any = { 1:0,2:0,3:0,4:0,5:0 };
    data.forEach((r: any) => breakdown[r.rating] = (breakdown[r.rating] || 0) + 1);
    return HttpResponse.json({ data, meta: { page, limit, total, totalPages }, averageRating: 4.5, ratingBreakdown: breakdown });
  }),
  http.post(`${API_ORIGIN}/seller/reviews/:id/reply`, async ({ params, request }) => {
    const body = (await request.json()) as any;
    return HttpResponse.json({ id: params.id, reply: body.reply, replied: true, replyDate: new Date().toISOString() });
  }),
];
