# CRUD · Panel de Control

Proyecto React + Vite + shadcn/ui + TanStack Query, construido según el Kickoff
(23 jun 2026): CRUD completo sobre el Google Sheet del cliente vía Apps Script,
sin login, multiplataforma, con theming dinámico 100% configurable.

## 1. Instalación

```bash
npm install
npm run dev
```

## 2. Conectar tu backend de Apps Script

Todo el frontend habla con un único punto de entrada. Abre:

```
src/config/api.js
```

y pega tu URL de Web App ahí:

```js
export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/TU_DEPLOYMENT_ID/exec";
```

No necesitas tocar nada más del frontend: todos los módulos ya llaman a esa
URL a través de `callAppsScript(action, ...)`.

## 3. Checklist de endpoints que tu Apps Script debe implementar

Marca aquí cuando cada acción esté lista en tu `doGet` / `doPost` de Apps Script.
Cada acción corresponde a una pantalla real del sistema — ninguna queda sin uso:

- [ ] `getConfig` — devuelve el JSON de marca guardado en PropertiesService
- [ ] `saveConfig` — guarda `{ companyName, logoUrl, fontFamily, colors }`
- [ ] `listProducts` — devuelve PRODUCTOS con `stockBySize` y `lowStock` por talla
- [ ] `adjustStock` — recibe `{ productId, size, delta, reason }`
- [ ] `listSales` — recibe `{ month }` (ej. `2026_06`) y devuelve el detalle del mes
- [ ] `createSale` — recibe `{ productId, size, quantity, unitPrice, total, date }`
- [ ] `voidSale` — recibe `{ saleId }`
- [ ] `getFinanceSummary` — recibe `{ period }` (`7d` | `30d` | `month`) y devuelve
      `{ totalSales, totalProfit, avgMargin, byProduct: [{ name, total }] }`

## 4. Estructura

```
src/
  config/api.js          → URL del backend + llamadas a Apps Script
  components/ui/         → primitivas shadcn (solo las usadas: button, card, input,
                            label, select, dialog, skeleton, badge)
  components/layout/      → AppShell (header/footer fijos + nav), ThemeProvider, Breadcrumbs
  hooks/                  → useConfig, useProducts, useSales, useFinance (TanStack Query)
  pages/                  → Dashboard, Ventas, Inventario, Finanzas, Configuracion
```

## 5. Reglas de optimización del código (proyecto CRUD)

- Sin código muerto, componentes sin uso, hooks innecesarios o servicios sin
  consumidor real.
- Sin abstracciones prematuras: cada componente de `ui/` existe porque al
  menos una página lo usa hoy.
- Sin lógica duplicada: formato de moneda/fecha vive solo en `lib/utils.js`;
  las llamadas a la API viven solo en `config/api.js`.

## 6. Próximos pasos (según Fases del Kickoff)

- Fase 1: desplegar el Apps Script y completar el checklist de arriba.
- Fase 2 (ya en este repo): shell, dashboard de tiles, modo claro/oscuro.
- Fase 3 (ya en este repo, pendiente de datos reales): Ventas, Inventario, Finanzas.
- Fase 4: pulir Configuración y desplegar en Firebase Hosting (`npm run build`
  genera `dist/`, listo para `firebase deploy`).
