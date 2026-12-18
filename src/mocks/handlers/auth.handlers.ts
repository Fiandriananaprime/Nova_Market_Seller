import { API_ORIGIN } from '../utils/api';
import { http, HttpResponse } from 'msw';
import { db, currentUserId } from '../utils/mock-db';
import { unauthorized } from '../utils/responses';

export const authHandlers = [
  http.get(`${API_ORIGIN}/auth/access/csrf`, () => HttpResponse.json({ csrfToken: 'mock-csrf-token' })),
  http.post(`${API_ORIGIN}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as any;
    const user = db.users.find((u: any) => (u.email === body.identifier || u.phone === body.identifier) && u.password === body.password);
    if (!user) return HttpResponse.json({ error: { code: 'INVALID_CREDENTIALS', message: 'invalid credentials' } }, { status: 401 });
    currentUserId.value = user.id;
    const { password, ...safe } = user;
    return HttpResponse.json(safe);
  }),
  http.post(`${API_ORIGIN}/auth/logout`, () => { currentUserId.value = ''; return new HttpResponse(null, { status: 204 }); }),
  http.post(`${API_ORIGIN}/auth/forgot-password`, () => HttpResponse.json({ ok: true })),
  http.get(`${API_ORIGIN}/auth/me`, () => {
    const u = db.users.find((x: any) => x.id === currentUserId.value);
    if (!u) return unauthorized();
    const { password, ...safe } = u;
    return HttpResponse.json(safe);
  }),
  http.post(`${API_ORIGIN}/auth/refresh`, () => {
    const u = db.users.find((x: any) => x.id === currentUserId.value);
    if (!u) return unauthorized();
    const { password, ...safe } = u;
    return HttpResponse.json({ user: safe, expiresAt: new Date(Date.now() + 3600000).toISOString() });
  }),
  http.post(`${API_ORIGIN}/auth/sudo/:channel`, () => HttpResponse.json({ ok: true })),
  http.post(`${API_ORIGIN}/auth/sudo/:channel/verify`, () => HttpResponse.json({ ok: true })),
];
