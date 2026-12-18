import { API_ORIGIN } from '../utils/api';
import { http, HttpResponse } from 'msw';
import { db } from '../utils/mock-db';
import { notFound, parsePage } from '../utils/responses';

export const orderHandlers = [
  http.get(`${API_ORIGIN}/seller/orders`, ({ request }) => {
    const url = new URL(request.url);
    const { page, limit } = parsePage(url);
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search');
    let items = [...db.orders];
    if (status) items = items.filter((o: any) => o.status === status);
    if (search) items = items.filter((o: any) => o.id.includes(search));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const data = items.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({ data, meta: { page, limit, total, totalPages } });
  }),
  http.get(`${API_ORIGIN}/seller/orders/:id`, ({ params }) => {
    const o = db.orders.find((x: any) => x.id === params.id);
    if (!o) return notFound();
    return HttpResponse.json(o);
  }),
  http.patch(`${API_ORIGIN}/seller/orders/:id`, async ({ params, request }) => {
    const body = (await request.json()) as any;
    const o = db.orders.find((x: any) => x.id === params.id);
    if (!o) return notFound();
    if (body.status) o.status = body.status;
    return HttpResponse.json(o);
  }),
];
