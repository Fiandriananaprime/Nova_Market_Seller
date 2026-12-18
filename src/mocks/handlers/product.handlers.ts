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
];
