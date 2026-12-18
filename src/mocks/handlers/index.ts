import { authHandlers } from './auth.handlers';
import { productHandlers } from './product.handlers';
import { orderHandlers } from './order.handlers';
import { accountHandlers } from './account.handlers';

export const handlers = [
  ...authHandlers,
  ...productHandlers,
  ...orderHandlers,
  ...accountHandlers,
];
