# 🥩 CarniExpress

Aplicación web progresiva (PWA) para una carnicería que vende cortes de carne **por kilogramo**, con seguimiento de pedidos en tiempo real, notificaciones push y operación por roles.

> Proyecto académico 2026 · 28 historias de usuario en 8 sprints.

---

## Contenido

- [Características](#características)
- [Tecnologías](#tecnologías)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Ejecución local](#ejecución-local)
- [Cuentas de demostración](#cuentas-de-demostración)
- [Variables de entorno](#variables-de-entorno)
- [Despliegue en producción](#despliegue-en-producción)
- [Flujo de ramas por sprint](#flujo-de-ramas-por-sprint)
- [API](#api)

---

## Características

| Sprint | Historias | Funcionalidad |
| --- | --- | --- |
| 1 | HU-001 a HU-004 | Registro, inicio/cierre de sesión, perfil y roles |
| 2 | HU-005 a HU-008 | Catálogo por categorías, búsqueda y detalle de producto |
| 3 | HU-009 a HU-012 | Carrito por kilogramo, cantidades de 0.5 kg y totales |
| 4 | HU-013 a HU-016 | Checkout con GPS, referencia, teléfono y método de pago |
| 5 | HU-017 a HU-020 | Confirmación, historial, seguimiento en 4 etapas y notificaciones push |
| 6 | HU-021 a HU-023 | Panel del empleado con contadores y filtros por estado |
| 7 | HU-024 a HU-026 | Gestión de pedidos, asignación de repartidor y verificación de transferencias |
| 8 | HU-027 a HU-028 | Entregas del repartidor, turno, confirmación de entrega y cobro en efectivo |

Roles: **CLIENTE**, **EMPLEADO**, **REPARTIDOR** y **ADMIN**.

---

## Tecnologías

**Backend**
- .NET 9 · ASP.NET Core Web API
- Entity Framework Core 9
- SQLite en desarrollo · PostgreSQL (Npgsql) en producción
- JWT + revocación de tokens
- WebPush (VAPID)
- Swagger

**Frontend**
- React 19 + TypeScript + Vite
- React Router
- PWA instalable (`vite-plugin-pwa`) con service worker propio para push
- Iconos Lucide
- Hoja de estilos propia con variables de diseño

---

## Estructura del repositorio

```
CarniExpress-back/
├── Controllers/          # Auth, catálogo, carrito, pedidos, push, perfil
├── Data/                 # DbContext, migraciones y datos iniciales
├── Models/               # Entidades y DTOs
├── Services/             # JWT y notificaciones push
├── Program.cs            # Configuración de la API
├── Dockerfile            # Imagen de producción del backend
├── render.yaml           # Blueprint de Render
└── frontend/
    ├── src/
    │   ├── pages/        # Login, catálogo, carrito, checkout, panel, entregas…
    │   ├── components/   # Layout, badges, timeline, tarjetas
    │   ├── context/      # Autenticación, carrito y toasts
    │   └── lib/          # Cliente API, formato y push
    ├── public/           # Logo, iconos e ilustraciones de productos
    └── vercel.json       # Configuración de despliegue en Vercel
```

---

## Ejecución local

### Requisitos

- [.NET SDK 9](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)

### Backend

```powershell
# En la raíz del repositorio
dotnet restore CarniExpress.Auth.csproj
dotnet run --project CarniExpress.Auth.csproj --urls http://localhost:5134
```

- En desarrollo usa SQLite (`carniexpress.db`) y crea el esquema + datos de ejemplo automáticamente.
- Swagger: <http://localhost:5134/swagger>
- Health check: <http://localhost:5134/health>

La clave JWT y las claves VAPID de desarrollo viven en `appsettings.Development.json`.

### Frontend

```powershell
cd frontend
npm ci
copy .env.example .env
npm run dev
```

- Aplicación: <http://localhost:5173>
- El `.env` debe apuntar la API: `VITE_API_URL=http://localhost:5134`

### Compilación de producción

```powershell
cd frontend
npm run build      # tsc --noEmit && vite build -> frontend/dist
```

---

## Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Cliente | `cliente@carniexpress.com` | `Cliente123` |
| Empleado | `empleado@carniexpress.com` | `Empleado123` |
| Repartidor | `repartidor@carniexpress.com` | `Repartidor123` |
| Administrador | `admin@carniexpress.com` | `Admin123` |

> En producción estas cuentas se siembran al primer arranque. Cambia sus contraseñas si el sitio será público.

---

## Variables de entorno

### Backend (Render / Docker)

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `ConnectionStrings__CarniExpress` | ✅ | Cadena de PostgreSQL; si contiene `Host=` se usa Npgsql, si no, SQLite |
| `Jwt__Key` | ✅ | Clave de firma, mínimo 32 bytes |
| `Jwt__Issuer` | — | Por defecto `CarniExpress` |
| `Jwt__Audience` | — | Por defecto `CarniExpress-Frontend` |
| `Vapid__PublicKey` | ✅ | Clave pública VAPID para push |
| `Vapid__PrivateKey` | ✅ | Clave privada VAPID para push |
| `Vapid__Subject` | — | `mailto:` de contacto |
| `Cors__Origins` | ✅ | Origen(es) del frontend separados por coma |
| `ASPNETCORE_ENVIRONMENT` | — | `Production` en el servidor |

### Frontend (Vercel)

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `VITE_API_URL` | ✅ | URL pública de la API, sin `/` final |

---

## Despliegue en producción

Arquitectura: **Vercel** (PWA) → **Render** (API) → **Neon** (PostgreSQL).

### 1. Base de datos en Neon

1. Crea un proyecto en <https://neon.tech> (plan gratuito).
2. Copia la cadena de conexión **con pooling** y el parámetro `sslmode=require`. Ejemplo:
   ```
   Host=ep-xxxx.us-east-2.aws.neon.tech;Database=neondb;Username=neondb_owner;Password=xxxx;SSL Mode=Require;Trust Server Certificate=true
   ```
3. No hace falta ejecutar SQL manualmente: al arrancar, la API aplica las migraciones de EF Core y siembra catálogo, usuarios y pedidos de ejemplo.

### 2. API en Render

1. Sube el repositorio a GitHub.
2. En Render elige **New + → Blueprint** y selecciona el repositorio (usa `render.yaml`).
3. Captura las variables marcadas como `sync: false`:
   - `ConnectionStrings__CarniExpress` con la cadena de Neon.
   - `Vapid__PublicKey` / `Vapid__PrivateKey` (puedes generar un par nuevo con `npx web-push generate-vapid-keys`).
   - `Cors__Origins` con la URL de Vercel, por ejemplo `https://carniexpress.vercel.app`.
4. Render construye el `Dockerfile`, expone `/health` y publica en `https://carniexpress-api.onrender.com`.

> El plan gratuito de Render suspende el servicio tras un periodo de inactividad; la primera petición puede tardar ~50 s.

### 3. Frontend en Vercel

1. En Vercel importa el mismo repositorio.
2. Configura **Root Directory = `frontend`** (Vercel detecta Vite y usa `frontend/vercel.json`).
3. Agrega la variable `VITE_API_URL=https://carniexpress-api.onrender.com`.
4. Despliega. El service worker y el manifest PWA se generan en cada build.
5. Si usas un dominio propio, agrégalo también a `Cors__Origins` en Render.

### 4. Verificación

- `GET https://carniexpress-api.onrender.com/health` → `{"status":"healthy",...}`
- Inicia sesión con las cuentas de demostración.
- Prueba un pedido de punta a punta: cliente → empleado → repartidor.

---

## Flujo de ramas por sprint

```
main
└── releace
    └── develop
        ├── sprint-1 … sprint-8   (una rama por sprint, merge --no-ff a develop)
```

1. Cada sprint se desarrolla en `sprint-N` y se integra a `develop` con `git merge --no-ff`.
2. Al cerrar la entrega: `develop` → `releace` → `main`.
3. Versión final etiquetada como `v1.0.0`.

El workflow `.github/workflows/ci.yml` compila el backend (.NET 9) y el frontend (typecheck + build) en cada push y pull request.

---

## API

Documentación interactiva en `/swagger`. Endpoints principales:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Inicio de sesión |
| `POST` | `/api/registro` | Registro de cliente |
| `POST` | `/api/sesion/cerrar` | Cierre de sesión (revoca el token) |
| `GET/PUT` | `/api/perfil` | Consultar / editar perfil |
| `GET` | `/api/catalogo` | Catálogo de productos |
| `GET/POST/PATCH/DELETE` | `/api/carrito/...` | Carrito por kilogramo |
| `POST` | `/api/pedidos` | Crear pedido |
| `GET` | `/api/pedidos/mios` | Historial del cliente |
| `GET` | `/api/pedidos/dashboard` | Panel del empleado |
| `PATCH` | `/api/pedidos/{id}/estado` | Avanzar/retroceder estado |
| `PATCH` | `/api/pedidos/{id}/repartidor` | Asignar repartidor |
| `PATCH` | `/api/pedidos/{id}/verificar-transferencia` | Verificar pago |
| `GET` | `/api/pedidos/entregas` | Entregas del repartidor |
| `PATCH` | `/api/pedidos/{id}/entregar` | Confirmar entrega y cobro |
| `GET/PATCH` | `/api/pedidos/turno` | Turno del repartidor |
| `GET` | `/api/push/clave-publica` | Clave pública VAPID |
| `POST` | `/api/pedidos/push/suscripcion` | Registrar suscripción push |

---

© 2026 CarniExpress · Proyecto académico.
