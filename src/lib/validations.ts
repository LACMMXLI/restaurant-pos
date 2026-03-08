import { z } from 'zod';

// Auth
export const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

// Users
export const createUserSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  roleId: z.number().int().positive(),
  branchId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateUserSchema = createUserSchema.partial().omit({ password: true }).extend({
  password: z.string().min(6).optional(),
});

// Products
export const createProductSchema = z.object({
  name: z.string().min(1).max(150),
  description: z.string().max(500).optional(),
  price: z.number().positive(),
  cost: z.number().positive().optional(),
  sku: z.string().max(50).optional(),
  image: z.string().max(500).optional(),
  categoryId: z.number().int().positive(),
  branchId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
  inStock: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const updateProductSchema = createProductSchema.partial();

// Categories
export const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(255).optional(),
  color: z.string().max(7).optional(),
  icon: z.string().max(50).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

// Orders
export const createOrderItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  notes: z.string().max(255).optional(),
});

export const createOrderSchema = z.object({
  type: z.enum(['DINE_IN', 'TAKEOUT', 'DELIVERY']).optional(),
  notes: z.string().optional(),
  customerId: z.number().int().positive().optional(),
  items: z.array(createOrderItemSchema).min(1, 'At least one item is required'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PREPARING', 'READY', 'DELIVERED', 'COMPLETED', 'CANCELLED']),
});

// Payments
export const createPaymentSchema = z.object({
  orderId: z.number().int().positive(),
  paymentMethodId: z.number().int().positive(),
  amount: z.number().positive(),
  receivedAmount: z.number().positive().optional(),
  reference: z.string().max(100).optional(),
});

// Cash Register
export const openCashRegisterSchema = z.object({
  openingAmount: z.number().min(0),
  notes: z.string().optional(),
});

export const closeCashRegisterSchema = z.object({
  closingAmount: z.number().min(0),
  notes: z.string().optional(),
});

export const cashMovementSchema = z.object({
  type: z.enum(['EXPENSE', 'DEPOSIT', 'WITHDRAWAL', 'ADJUSTMENT']),
  amount: z.number().positive(),
  description: z.string().max(255).optional(),
});

// Webhook
export const webhookEndpointSchema = z.object({
  url: z.string().url().max(500),
  events: z.array(z.string()).min(1),
  secret: z.string().min(16).max(128),
  isActive: z.boolean().optional(),
});

// API Key
export const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  permissions: z.record(z.boolean()).optional(),
  expiresAt: z.string().datetime().optional(),
});

// Business Config
export const updateConfigSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.string(),
  type: z.enum(['string', 'number', 'boolean', 'json']).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type OpenCashRegisterInput = z.infer<typeof openCashRegisterSchema>;
export type CloseCashRegisterInput = z.infer<typeof closeCashRegisterSchema>;
export type CashMovementInput = z.infer<typeof cashMovementSchema>;
