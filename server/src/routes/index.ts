import { Router } from 'express';
import { healthRouter } from './health.route.js';
import { authRouter } from './auth.route.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { categoryRouter } from './category.route.js';
import { productRouter } from './product.route.js';
import { shippingRouter } from './shipping.route.js';
import { paymentMethodRouter } from './paymentMethod.route.js';
import { cartRouter } from './cart.route.js';
import { orderRouter } from './order.route.js';
import { addressRouter } from './address.route.js';
import { adminCategoryRouter } from './admin.category.route.js';
import { adminProductRouter } from './admin.product.route.js';
import { adminVariantRouter } from './admin.variant.route.js';
import { adminUploadRouter } from './admin.upload.route.js';
import { adminShippingRouter } from './admin.shipping.route.js';
import { adminPaymentMethodRouter } from './admin.paymentMethod.route.js';

/**
 * Central route aggregator. Domain routers are mounted here as each is
 * built — catalog in Phase 4, cart/checkout in Phase 7, more admin in
 * Phase 10, etc. (see CLAUDE.md §9 and DOCS/API_DOCUMENTATION.md).
 * app.ts never needs to change when a new domain's routes are added.
 */
export const apiRouter = Router();

// ── Public API ──────────────────────────────────────────────────────────
apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/products', productRouter);
apiRouter.use('/shipping', shippingRouter);
apiRouter.use('/payment-methods', paymentMethodRouter);
// Cart is stateless + guest-accessible; order + address routes apply customer
// auth inline (self-guarded), so they live in the public block, not /admin.
apiRouter.use('/cart', cartRouter);
apiRouter.use('/orders', orderRouter);
apiRouter.use('/addresses', addressRouter);

// ── Admin API ─────────────────────────────────────────────────────────────
// The entire /admin namespace is guarded ONCE here by real JWT verification
// + an explicit admin role check (CLAUDE.md §68). Individual admin routers
// never repeat the guard, and there is no way to reach them unauthenticated.
const adminRouter = Router();
adminRouter.use(authenticate, authorizeRoles('admin'));
adminRouter.use('/categories', adminCategoryRouter);
adminRouter.use('/products', adminProductRouter);
adminRouter.use('/variants', adminVariantRouter);
adminRouter.use('/uploads', adminUploadRouter);
adminRouter.use('/shipping', adminShippingRouter);
adminRouter.use('/payment-methods', adminPaymentMethodRouter);
apiRouter.use('/admin', adminRouter);

apiRouter.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: { message: 'Dreamora Collections API — domain routes added phase by phase.' },
  });
});

export { healthRouter };
