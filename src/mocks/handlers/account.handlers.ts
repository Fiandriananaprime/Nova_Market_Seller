import { http, HttpResponse } from 'msw';
import { db, currentUserId } from '../utils/mock-db';
import { notFound, parsePage } from '../utils/responses';

export const accountHandlers = [
  http.get('/auth/access/csrf', () => HttpResponse.json({ csrfToken: 'mock-csrf-token' })),

  http.get('/seller/profile', () => {
    const u = db.users.find((x: any) => x.id === currentUserId.value);
    if (!u) return notFound();
    const { password, ...safe } = u;
    return HttpResponse.json(safe);
  }),

  http.get('/account/security', () => HttpResponse.json({
    twoFactorEnabled: false, emailVerified: true, phoneVerified: true,
    passwordLastChangedAt: new Date().toISOString(), lastLoginAt: new Date().toISOString(),
  })),
  http.get('/account/sessions', () => HttpResponse.json({ sessions: db.sessions })),
  http.delete('/account/sessions/:id', () => new HttpResponse(null, { status: 204 })),
  http.delete('/account/sessions', () => new HttpResponse(null, { status: 204 })),
  http.patch('/account/profile', async ({ request }) => {
    const body = (await request.json()) as any;
    const u = db.users.find((x: any) => x.id === currentUserId.value);
    if (u) Object.assign(u, body);
    return HttpResponse.json(u ? (({ password, ...r }) => r)(u) : body);
  }),
  http.get('/account/consents', () => HttpResponse.json({ marketings: true, analytics: true, personnalization: true })),
  http.patch('/account/consents', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json(body);
  }),

  http.post('/account/2fa/setup', () => HttpResponse.json({ secret: 'MOCK', otpauthUrl: 'otpauth://totp/Nova?secret=MOCK', qrCodeUrl: '' })),
  http.post('/account/2fa/verify', () => new HttpResponse(null, { status: 204 })),
  http.delete('/account/2fa', () => new HttpResponse(null, { status: 204 })),
  http.post('/account/2fa/recovery-codes', () => HttpResponse.json({ recoveryCodes: ['AAAA-BBBB'] })),
  http.post('/auth/sudo/:channel', () => HttpResponse.json({ ok: true })),
  http.post('/auth/sudo/:channel/verify', () => HttpResponse.json({ ok: true })),

  http.post('/account/data-export', () => HttpResponse.json({ accepted: true, exportId: 'exp-1' })),
  http.get('/account/data-export', () => new HttpResponse(null, { status: 404 })),

  http.get('/account/notifications', ({ request }) => {
    const url = new URL(request.url);
    const { page, limit } = parsePage(url);
    const total = db.notifications.length;
    const data = db.notifications.slice((page - 1) * limit, page * limit);
    return HttpResponse.json({ data, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  }),
  http.patch('/account/notifications', () => { db.notifications.forEach((n: any) => (n.read = true)); return new HttpResponse(null, { status: 204 }); }),
  http.patch('/account/notifications/:id', ({ params }) => {
    const n = db.notifications.find((x: any) => x.id === params.id);
    if (n) n.read = true;
    return new HttpResponse(null, { status: 204 });
  }),
];
