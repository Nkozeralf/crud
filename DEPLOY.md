# Guía de despliegue — Fases 1 a 4

No puedo ejecutar estos pasos por ti porque requieren tu cuenta de Google
y tu Sheet real (sin acceso de red ni credenciales desde este entorno).
Aquí está cada fase lista para que la ejecutes en ~30-40 min en total.

---

## Fase 1 — Backend funcional (Apps Script)

1. Abre el Sheet "FORMULARIO REGISTRO VENTAS 2026" → **Extensiones → Apps Script**.
2. Borra el contenido de `Code.gs` y pega el archivo `apps-script/Code.gs` de este repo.
3. **Antes de guardar**: abre tu hoja `PRODUCTOS`, mira la fila 1 (encabezados) y
   ajusta el bloque `HEADER_MAP` al inicio del script para que coincida
   exactamente con tus nombres de columna (ej. si tu columna de costo se
   llama "Costo" y no "Precio Costo", cambia esa línea).
4. Verifica también los nombres de las columnas por talla: el script
   espera `"<Talla> Ventas"` y `"<Talla> Total"` (ej. `"S Ventas"`,
   `"S Total"`). Ajusta `sizeVentasSuffix` / `sizeTotalSuffix` si tu
   convención es distinta.
5. **Implementar → Nueva implementación → Aplicación web**:
   - Ejecutar como: *Yo (tu cuenta)*
   - Quién tiene acceso: *Cualquier usuario* (sin login, según el kickoff)
6. Copia la URL `.../exec` que te entrega. Pruébala primero a mano:
   `TU_URL/exec?action=listProducts` debe devolver JSON con tus productos.
7. Si fallara, revisa el error: casi siempre es un nombre de columna que
   no coincide con `HEADER_MAP` — el mensaje de error te dice cuál falta.

✅ Fase 1 lista cuando `listProducts` y `getConfig` respondan JSON válido.

---

## Fase 2 y 3 — Frontend (ya construido en este repo)

1. Pega la URL del paso anterior en `src/config/api.js`:
   ```js
   export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby.../exec";
   ```
2. Instala y corre local:
   ```bash
   npm install
   npm run dev
   ```
3. Verifica en el navegador: Dashboard carga KPIs, Ventas registra y
   refleja en tu Sheet real, Inventario muestra stock por talla,
   Finanzas grafica, Configuración guarda marca y la aplica sin recargar.

✅ Fase 2-3 listas cuando puedas registrar una venta de prueba y verla
reflejada en tu Google Sheet real.

---

## Fase 4 — Configuración, pulido y Firebase Hosting

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com)
   (plan Spark, gratis) si aún no tienes uno.
2. Reemplaza `TU-PROJECT-ID-DE-FIREBASE` en `.firebaserc` por el ID real
   de tu proyecto.
3. Instala la CLI de Firebase si no la tienes:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
4. Genera el build de producción:
   ```bash
   npm run build
   ```
   Esto crea `dist/`, que es justo lo que `firebase.json` ya apunta a publicar.
5. Despliega:
   ```bash
   firebase deploy --only hosting
   ```
6. La CLI te entrega una URL `https://TU-PROJECT-ID.web.app` — esa es la
   que comparte el vendedor en el evento presencial.
7. (Opcional, PWA) El `manifest.webmanifest` ya está en `public/`. Para
   que el navegador ofrezca "instalar como app" de forma confiable,
   añade un ícono real en `public/icons/` y referencia sus tamaños
   (192x192, 512x512) dentro de `manifest.webmanifest` → `icons`.

✅ Fase 4 lista cuando la URL de Firebase cargue el dashboard con la
marca real del cliente ya configurada.

---

## Checklist final de validación con el cliente (sección 9 del kickoff)

- [ ] Datos de prueba en las 53 filas de PRODUCTOS, incluyendo casos como
      guantes/balaclavas que no usan las 6 tallas.
- [ ] Confirmar con el cliente qué columna representa stock disponible
      real (el script actual usa "Ventas acumuladas" como proxy — ver
      comentario en `listProducts()` de `Code.gs`).
- [ ] Probar con 2 usuarios simultáneos registrando ventas a la vez
      (valida el `LockService`).
- [ ] Decidir si se activa el PIN simple opcional antes de compartir el
      enlace ampliamente.
