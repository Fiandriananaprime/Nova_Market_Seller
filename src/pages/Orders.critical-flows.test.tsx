import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Orders from './Orders';

const mocks = vi.hoisted(() => ({
  getAllOrders: vi.fn(),
  getOrderById: vi.fn(),
  updateOrder: vi.fn(),
}));

vi.mock('@/service/order', () => ({
  getAllOrders: mocks.getAllOrders,
  getOrderById: mocks.getOrderById,
  updateOrder: mocks.updateOrder,
}));

vi.mock('@/components/ui', () => ({
  PageHeader: ({
    title,
    subtitle,
    badge,
  }: {
    title: string;
    subtitle: string;
    badge: React.ReactNode;
  }) => (
    <header>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {badge}
    </header>
  ),
  Button: ({
    children,
    disabled,
    onClick,
  }: {
    children: React.ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  SearchInput: () => null,
  OrderStatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
  PaymentBadge: ({ status }: { status: string }) => <span>{status}</span>,
  EmptyState: ({ title }: { title: string }) => <p>{title}</p>,
  Pagination: () => null,
  ConfirmModal: () => null,
  Toast: () => null,
  Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SlideOverDrawer: () => null,
  ViewToggle: () => null,
  Badge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const pendingOrder = {
  id: 'order-1',
  buyerId: 'buyer-1',
  buyerName: 'Ada Buyer',
  items: [
    {
      productId: 'product-1',
      productName: 'Market basket',
      image: '',
      price: 2500,
      qty: 1,
      sellerId: 'seller-1',
      sellerName: 'Local seller',
    },
  ],
  sellers: [{ id: 'seller-1', name: 'Local seller' }],
  subtotal: 2500,
  shippingFee: 0,
  total: 2500,
  status: 'pending',
  deliveryMethod: 'pickup' as const,
  paymentMethod: 'cod' as const,
  paymentStatus: 'pending' as const,
  note: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderOrders = () =>
  render(
    <MemoryRouter>
      <Orders />
    </MemoryRouter>,
  );

describe('seller order lifecycle controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAllOrders.mockResolvedValue({
      data: [pendingOrder],
      meta: { page: 1, limit: 40, total: 1, totalPages: 1 },
    });
    mocks.getOrderById.mockResolvedValue(pendingOrder);
  });

  afterEach(() => cleanup());

  it('sends the allowed next status and prevents duplicate updates while pending', async () => {
    let resolveUpdate!: (order: typeof pendingOrder) => void;
    mocks.updateOrder.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUpdate = resolve;
        }),
    );
    renderOrders();
    const advanceButton = await screen.findByRole('button', {
      name: 'orders.confirmOrder',
    });

    fireEvent.click(advanceButton);
    expect(mocks.updateOrder).toHaveBeenCalledWith('order-1', 'confirmed');
    expect((advanceButton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(advanceButton);
    expect(mocks.updateOrder).toHaveBeenCalledTimes(1);

    await act(async () => resolveUpdate({ ...pendingOrder, status: 'confirmed' }));
    expect(
      await screen.findByRole('button', { name: 'orders.markOutForDelivery' }),
    ).toBeTruthy();
  });

  it('keeps the previous state and offers a retry after the status API fails', async () => {
    mocks.updateOrder.mockRejectedValue(new Error('service unavailable'));
    renderOrders();
    const advanceButton = await screen.findByRole('button', {
      name: 'orders.confirmOrder',
    });

    fireEvent.click(advanceButton);

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(mocks.updateOrder).toHaveBeenCalledWith('order-1', 'confirmed');
    await waitFor(() =>
      expect((advanceButton as HTMLButtonElement).disabled).toBe(false),
    );
    expect(
      screen.getByRole('button', { name: 'orders.confirmOrder' }),
    ).toBeTruthy();
  });

  it('does not offer another transition for delivered orders', async () => {
    mocks.getAllOrders.mockResolvedValue({
      data: [{ ...pendingOrder, status: 'delivered' }],
      meta: { page: 1, limit: 40, total: 1, totalPages: 1 },
    });
    renderOrders();

    expect(await screen.findByText('order-1')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'orders.completed' }),
    ).toBeNull();
    expect(mocks.updateOrder).not.toHaveBeenCalled();
  });
});
