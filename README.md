# Restaurant POS - Sistema de Punto de Venta

Sistema POS completo para restaurante de comida rápida, desarrollado con Next.js, TypeScript, Prisma y MariaDB. Diseñado para funcionar en red local con soporte para integraciones externas vía API REST y Webhooks.

## Arquitectura Técnica

### Stack Tecnológico
- **Frontend & Backend**: Next.js 14 (App Router)
- **Lenguaje**: TypeScript
- **Base de Datos**: MariaDB (via Prisma ORM)
- **Estilos**: Tailwind CSS
- **Autenticación**: JWT con cookies HttpOnly
- **Validación**: Zod (frontend y backend)
- **Iconos**: Lucide React

### Estructura del Proyecto
```
src/
├── app/                    # Next.js App Router (pages + API routes)
│   ├── api/               # REST API endpoints
│   │   ├── auth/          # Autenticación (login, logout, me)
│   │   ├── products/      # CRUD de productos
│   │   ├── categories/    # CRUD de categorías
│   │   ├── orders/        # Gestión de órdenes
│   │   ├── payments/      # Procesamiento de pagos
│   │   ├── users/         # Gestión de usuarios
│   │   ├── sales/         # Reportes de ventas
│   │   ├── cash-register/ # Corte de caja
│   │   ├── webhooks/      # Webhooks entrantes y endpoints
│   │   ├── api-keys/      # Gestión de API keys
│   │   └── config/        # Configuración del negocio
│   ├── pos/               # Punto de Venta (caja)
│   ├── admin/             # Panel de administración
│   ├── cash-register/     # Corte de caja UI
│   └── login/             # Inicio de sesión
├── components/            # Componentes React reutilizables
│   ├── ui/               # Componentes base (Button, Input, Modal, etc.)
│   └── layout/           # Layout principal y sidebar
├── lib/                   # Utilidades y lógica compartida
│   ├── prisma.ts         # Cliente Prisma (singleton)
│   ├── auth.ts           # JWT, hashing, verificación
│   ├── validations.ts    # Esquemas Zod
│   ├── webhooks.ts       # Sistema de webhooks
│   ├── api-keys.ts       # Validación de API keys
│   ├── rate-limit.ts     # Rate limiting
│   ├── cors.ts           # Configuración CORS
│   └── api-response.ts   # Helpers de respuesta API
├── hooks/                 # React hooks personalizados
├── types/                 # Definiciones TypeScript
├── config/               # Constantes y configuración
├── middleware/            # Guards de autenticación
└── middleware.ts          # Next.js middleware global
```

### Decisiones Arquitectónicas

1. **Next.js como monolito**: Frontend y backend en un solo proyecto reduce complejidad de deployment y facilita el desarrollo en equipo pequeño.

2. **Prisma + MariaDB**: Prisma proporciona type-safety completo, migraciones automáticas y un query builder intuitivo. MariaDB es compatible con MySQL y funciona perfectamente en red local.

3. **JWT en cookies HttpOnly**: Más seguro que localStorage. Las cookies se envían automáticamente, simplificando el frontend.

4. **Zod para validación**: Validación consistente en frontend y backend con inferencia de tipos TypeScript.

5. **API Keys para integraciones**: Sistemas externos usan API keys (header `X-API-Key`), mientras usuarios internos usan JWT.

6. **Webhooks bidireccionales**: Salientes para notificar a sistemas externos, entrantes para recibir comandos/sincronización.

## Requisitos

- Node.js 18+
- MariaDB 10.5+ (o MySQL 8+)
- npm o yarn

## Instalación Local

### 1. Clonar el repositorio
```bash
git clone <repo-url>
cd restaurant-pos
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar MariaDB

Instalar MariaDB en tu sistema:
```bash
# Ubuntu/Debian
sudo apt install mariadb-server
sudo systemctl start mariadb

# macOS (Homebrew)
brew install mariadb
brew services start mariadb

# Windows - Descargar de https://mariadb.org/download/
```

Crear la base de datos y usuario:
```sql
mysql -u root -p

CREATE DATABASE restaurant_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'pos_user'@'localhost' IDENTIFIED BY 'pos_password';
GRANT ALL PRIVILEGES ON restaurant_pos.* TO 'pos_user'@'localhost';
FLUSH PRIVILEGES;
```

### 4. Configurar variables de entorno
```bash
cp .env.example .env
# Editar .env con tus credenciales de MariaDB
```

### 5. Ejecutar migraciones y seed
```bash
# Generar el cliente Prisma
npx prisma generate

# Ejecutar migraciones (crear tablas)
npx prisma migrate dev --name init

# Cargar datos de ejemplo
npx prisma db seed
```

### 6. Iniciar en desarrollo
```bash
npm run dev
```

Abrir http://localhost:3000 en el navegador.

### 7. Compilar para producción
```bash
npm run build
npm run start
```

### 8. Exponer en red local
Para acceder desde otros dispositivos en la red local:
```bash
# Desarrollo
npm run dev -- -H 0.0.0.0

# Producción
npm run start -- -H 0.0.0.0
```

Acceder desde otros dispositivos usando la IP del servidor: `http://192.168.1.X:3000`

## Credenciales de Prueba

| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| admin | admin123 | Administrador |
| cajero1 | cajero123 | Cajero |
| supervisor1 | super123 | Supervisor |

## Módulos del Sistema

### POS / Caja (`/pos`)
- Grid de productos por categoría
- Barra de búsqueda
- Carrito con modificación de cantidades
- Cálculo automático de subtotal, IVA y total
- Selección de método de pago
- Cálculo de cambio para efectivo
- Generación de ticket
- Botones rápidos de monto

### Administración (`/admin/*`)
- **Productos** (`/admin/products`): CRUD completo, búsqueda, filtros
- **Categorías** (`/admin/categories`): CRUD con colores y orden
- **Usuarios** (`/admin/users`): Gestión de usuarios y roles
- **Ventas** (`/admin/sales`): Reportes con filtros por fecha, productos más vendidos, ventas por método de pago
- **Configuración** (`/admin/config`): Config del negocio, API keys, webhook endpoints

### Corte de Caja (`/cash-register`)
- Apertura con monto inicial
- Registro de movimientos (depósitos, retiros, gastos)
- Cierre con comparación esperado vs real
- Historial de cortes

## API REST

Todos los endpoints están bajo `/api/`. Autenticación vía:
- **Cookie**: `pos-token` (para el frontend)
- **Bearer Token**: `Authorization: Bearer <token>` (para llamadas directas)
- **API Key**: `X-API-Key: <key>` (para integraciones externas)

### Endpoints

#### Autenticación
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Obtener usuario actual |
| POST | `/api/auth/logout` | Cerrar sesión |

**Login Request:**
```json
POST /api/auth/login
{
  "username": "admin",
  "password": "admin123"
}
```

**Login Response:**
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "username": "admin", "role": "admin" },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

#### Productos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/products` | Listar productos |
| GET | `/api/products/:id` | Obtener producto |
| POST | `/api/products` | Crear producto |
| PUT | `/api/products/:id` | Actualizar producto |
| DELETE | `/api/products/:id` | Desactivar producto |

**Query params**: `page`, `limit`, `categoryId`, `search`, `active`

#### Categorías
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/categories` | Listar categorías |
| GET | `/api/categories/:id` | Obtener categoría |
| POST | `/api/categories` | Crear categoría |
| PUT | `/api/categories/:id` | Actualizar categoría |
| DELETE | `/api/categories/:id` | Desactivar categoría |

#### Órdenes
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/orders` | Listar órdenes |
| GET | `/api/orders/:id` | Obtener orden |
| POST | `/api/orders` | Crear orden |
| PATCH | `/api/orders/:id` | Actualizar estado |

**Crear Orden:**
```json
POST /api/orders
{
  "type": "DINE_IN",
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 5, "quantity": 1 }
  ],
  "notes": "Sin cebolla"
}
```

**Actualizar Estado:**
```json
PATCH /api/orders/1
{
  "status": "PREPARING"
}
```

#### Pagos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/payments` | Listar pagos |
| POST | `/api/payments` | Registrar pago |

**Registrar Pago:**
```json
POST /api/payments
{
  "orderId": 1,
  "paymentMethodId": 1,
  "amount": 283.00,
  "receivedAmount": 300.00
}
```

#### Ventas
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/sales` | Reporte de ventas |

**Query params**: `period` (today, week, month), `dateFrom`, `dateTo`

#### Caja
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/cash-register` | Listar registros |
| POST | `/api/cash-register` | Abrir/Cerrar/Movimiento |

#### Usuarios
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/users` | Listar usuarios |
| POST | `/api/users` | Crear usuario |
| PUT | `/api/users/:id` | Actualizar usuario |
| DELETE | `/api/users/:id` | Desactivar usuario |

#### API Keys
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/api-keys` | Listar API keys |
| POST | `/api/api-keys` | Crear API key |

#### Webhook Endpoints
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/webhooks/endpoints` | Listar endpoints |
| POST | `/api/webhooks/endpoints` | Registrar endpoint |

#### Webhook Entrante
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/webhooks/incoming` | Recibir webhook |

#### Configuración
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/config` | Obtener configuración |
| POST | `/api/config` | Guardar configuración |

## Webhooks

### Eventos Salientes
El sistema envía webhooks cuando ocurren los siguientes eventos:

| Evento | Descripción |
|--------|-------------|
| `order.created` | Se crea una nueva orden |
| `order.paid` | Se registra un pago |
| `order.cancelled` | Se cancela una orden |
| `order.status_changed` | Cambia el estado de una orden |
| `cash_register.closed` | Se cierra un corte de caja |

**Payload de ejemplo (order.created):**
```json
{
  "event": "order.created",
  "data": {
    "orderId": 1,
    "orderNumber": "202403080001",
    "total": 283.00,
    "items": 3,
    "status": "PENDING"
  },
  "timestamp": "2024-03-08T12:00:00.000Z"
}
```

**Headers enviados:**
```
Content-Type: application/json
X-Webhook-Signature: <HMAC-SHA256 signature>
X-Webhook-Event: order.created
```

### Verificación de Firma
```javascript
const crypto = require('crypto');

function verifySignature(payload, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}
```

### Webhook Entrante
Envía un POST a `/api/webhooks/incoming`:

```bash
curl -X POST http://localhost:3000/api/webhooks/incoming \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Event: order.create" \
  -H "X-Webhook-Signature: <firma>" \
  -d '{
    "items": [
      { "productId": 1, "quantity": 2 }
    ]
  }'
```

### Registrar un Endpoint de Webhook
```bash
curl -X POST http://localhost:3000/api/webhooks/endpoints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "url": "https://mi-sistema.com/webhook",
    "events": ["order.created", "order.paid"],
    "secret": "mi-secreto-de-webhook-seguro"
  }'
```

## Integración con Sistema Externo (Ejemplo)

### 1. Obtener API Key
Desde `/admin/config`, crear una nueva API Key. Guardar el `key` y `secret`.

### 2. Consultar Productos
```bash
curl -X GET http://192.168.1.100:3000/api/products \
  -H "X-API-Key: <tu-api-key>"
```

### 3. Crear Orden desde Sistema Externo
```bash
curl -X POST http://192.168.1.100:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <tu-api-key>" \
  -d '{
    "type": "DELIVERY",
    "items": [
      { "productId": 1, "quantity": 2 },
      { "productId": 13, "quantity": 2 }
    ],
    "notes": "Pedido desde app de delivery"
  }'
```

### 4. Registrar Webhook para Recibir Actualizaciones
```bash
curl -X POST http://192.168.1.100:3000/api/webhooks/endpoints \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <tu-api-key>" \
  -d '{
    "url": "https://mi-app.com/pos-webhook",
    "events": ["order.created", "order.paid", "order.status_changed"],
    "secret": "webhook-secret-minimo-16-chars"
  }'
```

## Flujo Completo: Crear Orden → Pago

1. **Cajero abre caja** → `POST /api/cash-register` con `action: "open"`
2. **Cliente ordena** → Cajero selecciona productos en POS
3. **Se crea la orden** → `POST /api/orders` con items
4. **Se procesa el pago** → `POST /api/payments` con método y monto
5. **Se genera ticket** → Visualización y opción de impresión
6. **Se registra movimiento** → Automático en la caja abierta
7. **Se disparan webhooks** → `order.created` y `order.paid`
8. **Al final del turno** → `POST /api/cash-register` con `action: "close"`

## Seguridad

- JWT con expiración configurable
- Cookies HttpOnly y Secure
- Hashing bcrypt con salt de 12 rounds
- Validación Zod en todos los endpoints
- Rate limiting configurable
- API Keys con permisos granulares
- Firma HMAC-SHA256 para webhooks
- CORS configurable por origen
- Roles y permisos por ruta

## Escalabilidad

Para escalar el sistema:
1. **Múltiples sucursales**: El modelo `Branch` ya está integrado
2. **Base de datos remota**: Cambiar `DATABASE_URL` a un servidor remoto
3. **Cache**: Agregar Redis para caché de productos y sesiones
4. **Cola de mensajes**: Usar Bull/BullMQ para webhooks asíncronos
5. **Balanceo de carga**: Múltiples instancias de Next.js detrás de Nginx
6. **CDN**: Servir assets estáticos desde CDN
7. **Monitoring**: Agregar Sentry o similar para tracking de errores

## Variables de Entorno

Ver `.env.example` para la lista completa de variables configurables.

## Licencia

Uso privado. Todos los derechos reservados.
