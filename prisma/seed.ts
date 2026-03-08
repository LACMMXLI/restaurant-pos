import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ============================================
  // ROLES
  // ============================================
  const adminRole = await prisma.role.upsert({
    where: { name: 'admin' },
    update: {},
    create: {
      name: 'admin',
      description: 'Administrador del sistema con acceso completo',
      permissions: {
        products: true, categories: true, users: true, orders: true,
        payments: true, sales: true, cashRegister: true, config: true,
        apiKeys: true, webhooks: true,
      },
    },
  });

  const cashierRole = await prisma.role.upsert({
    where: { name: 'cashier' },
    update: {},
    create: {
      name: 'cashier',
      description: 'Cajero con acceso al punto de venta',
      permissions: {
        orders: true, payments: true, cashRegister: true,
      },
    },
  });

  const supervisorRole = await prisma.role.upsert({
    where: { name: 'supervisor' },
    update: {},
    create: {
      name: 'supervisor',
      description: 'Supervisor con acceso a reportes y administración parcial',
      permissions: {
        products: true, categories: true, orders: true, payments: true,
        sales: true, cashRegister: true,
      },
    },
  });

  console.log('Roles created:', adminRole.name, cashierRole.name, supervisorRole.name);

  // ============================================
  // BRANCH
  // ============================================
  const branch = await prisma.branch.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Sucursal Principal',
      address: 'Av. Principal #123, Col. Centro',
      phone: '555-123-4567',
    },
  });

  console.log('Branch created:', branch.name);

  // ============================================
  // USERS
  // ============================================
  const hashedPassword = await bcrypt.hash('admin123', 12);
  const cashierPassword = await bcrypt.hash('cajero123', 12);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@restaurant.com',
      password: hashedPassword,
      firstName: 'Carlos',
      lastName: 'González',
      roleId: adminRole.id,
      branchId: branch.id,
    },
  });

  const cashier = await prisma.user.upsert({
    where: { username: 'cajero1' },
    update: {},
    create: {
      username: 'cajero1',
      email: 'cajero1@restaurant.com',
      password: cashierPassword,
      firstName: 'María',
      lastName: 'López',
      roleId: cashierRole.id,
      branchId: branch.id,
    },
  });

  const supervisor = await prisma.user.upsert({
    where: { username: 'supervisor1' },
    update: {},
    create: {
      username: 'supervisor1',
      email: 'supervisor@restaurant.com',
      password: await bcrypt.hash('super123', 12),
      firstName: 'Roberto',
      lastName: 'Martínez',
      roleId: supervisorRole.id,
      branchId: branch.id,
    },
  });

  console.log('Users created:', admin.username, cashier.username, supervisor.username);

  // ============================================
  // CATEGORIES
  // ============================================
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { name: 'Hamburguesas' },
      update: {},
      create: { name: 'Hamburguesas', description: 'Hamburguesas clásicas y especiales', color: '#ef4444', icon: 'burger', sortOrder: 1 },
    }),
    prisma.category.upsert({
      where: { name: 'Hot Dogs' },
      update: {},
      create: { name: 'Hot Dogs', description: 'Hot dogs y salchichas', color: '#f59e0b', icon: 'hotdog', sortOrder: 2 },
    }),
    prisma.category.upsert({
      where: { name: 'Papas Fritas' },
      update: {},
      create: { name: 'Papas Fritas', description: 'Papas fritas y acompañamientos', color: '#eab308', icon: 'fries', sortOrder: 3 },
    }),
    prisma.category.upsert({
      where: { name: 'Bebidas' },
      update: {},
      create: { name: 'Bebidas', description: 'Refrescos, aguas y bebidas', color: '#3b82f6', icon: 'cup', sortOrder: 4 },
    }),
    prisma.category.upsert({
      where: { name: 'Postres' },
      update: {},
      create: { name: 'Postres', description: 'Postres y dulces', color: '#ec4899', icon: 'cake', sortOrder: 5 },
    }),
    prisma.category.upsert({
      where: { name: 'Combos' },
      update: {},
      create: { name: 'Combos', description: 'Paquetes y promociones', color: '#8b5cf6', icon: 'combo', sortOrder: 6 },
    }),
    prisma.category.upsert({
      where: { name: 'Ensaladas' },
      update: {},
      create: { name: 'Ensaladas', description: 'Ensaladas frescas', color: '#22c55e', icon: 'salad', sortOrder: 7 },
    }),
    prisma.category.upsert({
      where: { name: 'Extras' },
      update: {},
      create: { name: 'Extras', description: 'Extras y adicionales', color: '#64748b', icon: 'plus', sortOrder: 8 },
    }),
  ]);

  console.log('Categories created:', categories.length);

  // ============================================
  // PRODUCTS
  // ============================================
  const productData = [
    // Hamburguesas
    { name: 'Hamburguesa Clásica', description: 'Carne de res 150g, lechuga, tomate, cebolla', price: 89.00, cost: 35.00, sku: 'HAM-001', categoryId: categories[0].id, sortOrder: 1 },
    { name: 'Hamburguesa Doble', description: 'Doble carne 300g, queso cheddar, tocino', price: 129.00, cost: 55.00, sku: 'HAM-002', categoryId: categories[0].id, sortOrder: 2 },
    { name: 'Hamburguesa BBQ', description: 'Carne 150g, salsa BBQ, aros de cebolla, queso', price: 109.00, cost: 42.00, sku: 'HAM-003', categoryId: categories[0].id, sortOrder: 3 },
    { name: 'Hamburguesa Pollo', description: 'Pechuga empanizada, mayonesa, lechuga', price: 95.00, cost: 38.00, sku: 'HAM-004', categoryId: categories[0].id, sortOrder: 4 },
    { name: 'Hamburguesa Hawaiana', description: 'Carne 150g, piña asada, jamón, queso', price: 105.00, cost: 40.00, sku: 'HAM-005', categoryId: categories[0].id, sortOrder: 5 },

    // Hot Dogs
    { name: 'Hot Dog Clásico', description: 'Salchicha, mostaza, cátsup', price: 45.00, cost: 15.00, sku: 'HOT-001', categoryId: categories[1].id, sortOrder: 1 },
    { name: 'Hot Dog Especial', description: 'Salchicha, tocino, queso, jalapeño', price: 65.00, cost: 25.00, sku: 'HOT-002', categoryId: categories[1].id, sortOrder: 2 },
    { name: 'Hot Dog Jumbo', description: 'Salchicha jumbo, todos los ingredientes', price: 79.00, cost: 30.00, sku: 'HOT-003', categoryId: categories[1].id, sortOrder: 3 },

    // Papas Fritas
    { name: 'Papas Fritas Chicas', description: 'Porción individual', price: 35.00, cost: 10.00, sku: 'PAP-001', categoryId: categories[2].id, sortOrder: 1 },
    { name: 'Papas Fritas Grandes', description: 'Porción grande para compartir', price: 55.00, cost: 18.00, sku: 'PAP-002', categoryId: categories[2].id, sortOrder: 2 },
    { name: 'Papas con Queso', description: 'Papas fritas con queso cheddar derretido', price: 65.00, cost: 22.00, sku: 'PAP-003', categoryId: categories[2].id, sortOrder: 3 },
    { name: 'Papas Gajo', description: 'Papas gajo sazonadas', price: 49.00, cost: 15.00, sku: 'PAP-004', categoryId: categories[2].id, sortOrder: 4 },

    // Bebidas
    { name: 'Refresco Chico', description: 'Coca-Cola, Sprite, Fanta 355ml', price: 25.00, cost: 8.00, sku: 'BEB-001', categoryId: categories[3].id, sortOrder: 1 },
    { name: 'Refresco Grande', description: 'Coca-Cola, Sprite, Fanta 600ml', price: 35.00, cost: 12.00, sku: 'BEB-002', categoryId: categories[3].id, sortOrder: 2 },
    { name: 'Agua Natural', description: 'Agua natural 500ml', price: 18.00, cost: 5.00, sku: 'BEB-003', categoryId: categories[3].id, sortOrder: 3 },
    { name: 'Agua Mineral', description: 'Agua mineral 355ml', price: 22.00, cost: 7.00, sku: 'BEB-004', categoryId: categories[3].id, sortOrder: 4 },
    { name: 'Limonada', description: 'Limonada natural 500ml', price: 30.00, cost: 8.00, sku: 'BEB-005', categoryId: categories[3].id, sortOrder: 5 },
    { name: 'Malteada', description: 'Chocolate, vainilla o fresa', price: 55.00, cost: 18.00, sku: 'BEB-006', categoryId: categories[3].id, sortOrder: 6 },

    // Postres
    { name: 'Helado Sencillo', description: 'Una bola de helado', price: 30.00, cost: 10.00, sku: 'POS-001', categoryId: categories[4].id, sortOrder: 1 },
    { name: 'Helado Doble', description: 'Dos bolas de helado con topping', price: 45.00, cost: 15.00, sku: 'POS-002', categoryId: categories[4].id, sortOrder: 2 },
    { name: 'Brownie', description: 'Brownie de chocolate con helado', price: 55.00, cost: 18.00, sku: 'POS-003', categoryId: categories[4].id, sortOrder: 3 },

    // Combos
    { name: 'Combo Clásico', description: 'Hamburguesa clásica + papas chicas + refresco', price: 135.00, cost: 50.00, sku: 'COM-001', categoryId: categories[5].id, sortOrder: 1 },
    { name: 'Combo Doble', description: 'Hamburguesa doble + papas grandes + refresco', price: 189.00, cost: 75.00, sku: 'COM-002', categoryId: categories[5].id, sortOrder: 2 },
    { name: 'Combo Familiar', description: '2 hamburguesas + papas grandes + 2 refrescos', price: 259.00, cost: 95.00, sku: 'COM-003', categoryId: categories[5].id, sortOrder: 3 },
    { name: 'Combo Kids', description: 'Hamburguesa chica + papas chicas + refresco chico', price: 89.00, cost: 35.00, sku: 'COM-004', categoryId: categories[5].id, sortOrder: 4 },

    // Ensaladas
    { name: 'Ensalada César', description: 'Lechuga romana, crutones, parmesano, aderezo césar', price: 75.00, cost: 25.00, sku: 'ENS-001', categoryId: categories[6].id, sortOrder: 1 },
    { name: 'Ensalada Mixta', description: 'Lechuga, tomate, pepino, zanahoria', price: 55.00, cost: 18.00, sku: 'ENS-002', categoryId: categories[6].id, sortOrder: 2 },

    // Extras
    { name: 'Extra Queso', description: 'Porción extra de queso', price: 15.00, cost: 5.00, sku: 'EXT-001', categoryId: categories[7].id, sortOrder: 1 },
    { name: 'Extra Tocino', description: 'Porción extra de tocino', price: 20.00, cost: 8.00, sku: 'EXT-002', categoryId: categories[7].id, sortOrder: 2 },
    { name: 'Extra Guacamole', description: 'Porción de guacamole', price: 25.00, cost: 10.00, sku: 'EXT-003', categoryId: categories[7].id, sortOrder: 3 },
  ];

  for (const p of productData) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: { ...p, branchId: branch.id },
    });
  }

  console.log('Products created:', productData.length);

  // ============================================
  // PAYMENT METHODS
  // ============================================
  const paymentMethods = await Promise.all([
    prisma.paymentMethod.upsert({ where: { name: 'Efectivo' }, update: {}, create: { name: 'Efectivo', description: 'Pago en efectivo' } }),
    prisma.paymentMethod.upsert({ where: { name: 'Tarjeta de Débito' }, update: {}, create: { name: 'Tarjeta de Débito', description: 'Pago con tarjeta de débito' } }),
    prisma.paymentMethod.upsert({ where: { name: 'Tarjeta de Crédito' }, update: {}, create: { name: 'Tarjeta de Crédito', description: 'Pago con tarjeta de crédito' } }),
    prisma.paymentMethod.upsert({ where: { name: 'Transferencia' }, update: {}, create: { name: 'Transferencia', description: 'Pago por transferencia bancaria' } }),
  ]);

  console.log('Payment methods created:', paymentMethods.length);

  // ============================================
  // CUSTOMERS
  // ============================================
  await Promise.all([
    prisma.customer.upsert({
      where: { id: 1 },
      update: {},
      create: { name: 'Cliente General', phone: '555-000-0000' },
    }),
    prisma.customer.upsert({
      where: { id: 2 },
      update: {},
      create: { name: 'Juan Pérez', email: 'juan@email.com', phone: '555-111-2222', address: 'Calle Falsa 123' },
    }),
    prisma.customer.upsert({
      where: { id: 3 },
      update: {},
      create: { name: 'Ana García', email: 'ana@email.com', phone: '555-333-4444' },
    }),
  ]);

  console.log('Customers created');

  // ============================================
  // BUSINESS CONFIG
  // ============================================
  const configData = [
    { key: 'business_name', value: 'Mi Restaurante de Comida Rápida', type: 'string' },
    { key: 'business_address', value: 'Av. Principal #123, Col. Centro', type: 'string' },
    { key: 'business_phone', value: '555-123-4567', type: 'string' },
    { key: 'business_email', value: 'contacto@mirestaurante.com', type: 'string' },
    { key: 'tax_rate', value: '0.16', type: 'number' },
    { key: 'currency', value: 'MXN', type: 'string' },
    { key: 'ticket_footer', value: 'Gracias por su preferencia', type: 'string' },
  ];

  for (const c of configData) {
    await prisma.businessConfig.upsert({
      where: { key: c.key },
      update: {},
      create: c,
    });
  }

  console.log('Business config created');

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
