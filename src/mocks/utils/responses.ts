import { http, HttpResponse } from 'msw';

export const ok = (body: any) => HttpResponse.json(body, { status: 200 });
export const created = (body: any) => HttpResponse.json(body, { status: 201 });
export const noContent = () => new HttpResponse(null, { status: 204 });
export const notFound = (message = 'Not found') =>
  HttpResponse.json({ error: { code: 'NOT_FOUND', message } }, { status: 404 });
export const badRequest = (message = 'Bad request', details?: any) =>
  HttpResponse.json({ error: { code: 'BAD_REQUEST', message, details } }, { status: 400 });
export const unauthorized = (message = 'Unauthorized') =>
  HttpResponse.json({ error: { code: 'UNAUTHORIZED', message } }, { status: 401 });
export const forbidden = (message = 'Forbidden') =>
  HttpResponse.json({ error: { code: 'FORBIDDEN', message } }, { status: 403 });
export const parsePage = (url: URL) => {
  const page = Number(url.searchParams.get('page') || '1');
  const limit = Number(url.searchParams.get('limit') || '20');
  return { page: Number.isFinite(page) && page > 0 ? page : 1, limit: Number.isFinite(limit) && limit > 0 ? limit : 20 };
};
export const paginate = <T,>(items: T[], page = 1, limit = 20) => {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const data = items.slice((page - 1) * limit, page * limit);
  return { data, meta: { page, limit, total, totalPages } };
};
