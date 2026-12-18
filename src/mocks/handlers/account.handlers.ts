import { API_ORIGIN } from '../utils/api';
import { http, HttpResponse } from 'msw';
import { db, currentUserId } from '../utils/mock-db';
import { notFound, parsePage } from '../utils/responses';

export const accountHandlers = [
  http.get(`${API_ORIGIN}/auth/access/csrf`, () => HttpResponse.json({ csrfToken: 'mock-csrf-token' })),

  http.get(`${API_ORIGIN}/seller/profile`, () => {
    const u = db.users.find((x: any) => x.id === currentUserId.value);
    if (!u) return notFound();
    const { password, ...safe } = u;
    return HttpResponse.json(safe);
  }),

  http.get(`${API_ORIGIN}/account/security`, () => HttpResponse.json({
    twoFactorEnabled: false, emailVerified: true, phoneVerified: true,
    passwordLastChangedAt: new Date().toISOString(), lastLoginAt: new Date().toISOString(),
  })),
  http.get(`${API_ORIGIN}/account/sessions`, () => HttpResponse.json({ sessions: db.sessions })),
  http.delete(`${API_ORIGIN}/account/sessions/:id`, () => new HttpResponse(null, { status: 204 })),
  http.delete(`${API_ORIGIN}/account/sessions`, () => new HttpResponse(null, { status: 204 })),
  http.patch(`${API_ORIGIN}/account/profile`, async ({ request }) => {
    const body = (await request.json()) as any;
    const u = db.users.find((x: any) => x.id === currentUserId.value);
    if (u) Object.assign(u, body);
    return HttpResponse.json(u ? (({ password, ...r }) => r)(u) : body);
  }),
  http.get(`${API_ORIGIN}/account/consents`, () => HttpResponse.json({ marketings: true, analytics: true, personnalization: true })),
  http.patch(`${API_ORIGIN}/account/consents`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json(body);
  }),

  http.post(`${API_ORIGIN}/account/2fa/setup`, () => HttpResponse.json({ secret: 'MOCK', otpauthUrl: 'otpauth://totp/Nova?secret=MOCK', qrCodeUrl: '' })),
  http.post(`${API_ORIGIN}/account/2fa/verify`, () => new HttpResponse(null, { status: 204 })),
  http.delete(`${API_ORIGIN}/account/2fa`, () => new HttpResponse(null, { status: 204 })),
  http.post(`${API_ORIGIN}/account/2fa/recovery-codes`, () => HttpResponse.json({ recoveryCodes: ['AAAA-BBBB'] })),
  http.post(`${API_ORIGIN}/auth/sudo/:channel`, () => HttpResponse.json({ ok: true })),
  http.post(`${API_ORIGIN}/auth/sudo/:channel/verify`, () => HttpResponse.json({ ok: true })),

  http.post(`${API_ORIGIN}/account/data-export`, () => HttpResponse.json({ accepted: true, exportId: 'exp-1' })),
  http.get(`${API_ORIGIN}/account/data-export`, () => new HttpResponse(null, { status: 404 })),

  http.get(`${API_ORIGIN}/account/notifications`, ({ request }) => {
    const url = new URL(request.url);
    const { page, limit } = parsePage(url);
    const total = db.notifications.length;
    const data = db.notifications.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({ data, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  }),
  http.patch(`${API_ORIGIN}/account/notifications`, () => { db.notifications.forEach((n: any) => (n.read = true)); return new HttpResponse(null, { status: 204 }); }),
  http.patch(`${API_ORIGIN}/account/notifications/:id`, ({ params }) => {
    const n = db.notifications.find((x: any) => x.id === params.id);
    if (n) n.read = true;
    return new HttpResponse(null, { status: 204 });
  }),
];
