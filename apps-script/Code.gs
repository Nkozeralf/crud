/**
 * GLOWY BEAUTY — Backend (Apps Script Web App)
 * ---------------------------------------------------------------
 * Implementa las 8 acciones que el frontend (src/config/api.js) ya
 * consume. No crea hojas nuevas: lee/escribe sobre PRODUCTOS y
 * RESUMEN VENTAS, y usa PropertiesService para lo que no cabe en el
 * Sheet (config de marca, detalle de venta por mes).
 *
 * ADAPTAR ANTES DE DESPLEGAR (ver sección "MAPEO DE COLUMNAS" abajo):
 * los nombres exactos de columna en tu hoja PRODUCTOS pueden no
 * coincidir 1:1 con los que se asumen aquí. El kickoff deja esto como
 * pendiente de validación (sección 8, riesgo de "bloques de talla").
 * Ajusta HEADER_MAP una sola vez, con los encabezados reales de tu
 * fila 1 de PRODUCTOS.
 */

// ====================== CONFIGURACIÓN ======================

const SHEET_PRODUCTOS = "PRODUCTOS";
const SHEET_RESUMEN = "RESUMEN VENTAS";
const SIZES = ["Única", "S", "M", "L", "XL", "XXL"];
const LOW_STOCK_THRESHOLD = 3;

/**
 * MAPEO DE COLUMNAS — AJUSTAR a los encabezados reales de la fila 1
 * de PRODUCTOS. Las claves de la izquierda son fijas (las usa el
 * código); los valores de la derecha deben coincidir EXACTO con el
 * texto del encabezado en tu Sheet.
 */
const HEADER_MAP = {
  id: "Producto", // si no hay columna ID, se usa el nombre del producto como id
  name: "Producto",
  cost: "Precio Costo",
  price: "Precio Venta",
  margin: "Margen",
  // Por cada talla se esperan dos columnas: "<Talla> Ventas" y "<Talla> Total"
  sizeVentasSuffix: "Ventas",
  sizeTotalSuffix: "Total",
};

// ====================== ENRUTADOR ======================

function doGet(e) {
  return route(e);
}

function doPost(e) {
  return route(e);
}

function route(e) {
  const action = e.parameter.action;
  const payload = e.postData ? JSON.parse(e.postData.contents || "{}") : {};

  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // evita condiciones de carrera entre los 2 usuarios concurrentes

  try {
    let data;
    switch (action) {
      case "getConfig":
        data = getConfig();
        break;
      case "saveConfig":
        data = saveConfig(payload);
        break;
      case "listProducts":
        data = listProducts();
        break;
      case "adjustStock":
        data = adjustStock(payload);
        break;
      case "listSales":
        data = listSales(payload.month);
        break;
      case "createSale":
        data = createSale(payload);
        break;
      case "voidSale":
        data = voidSale(payload.saleId);
        break;
      case "getFinanceSummary":
        data = getFinanceSummary(payload.period);
        break;
      default:
        return respond({ ok: false, error: "Acción desconocida: " + action });
    }
    return respond({ ok: true, data });
  } catch (err) {
    return respond({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function respond(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// ====================== CONFIGURACIÓN DE MARCA ======================

function getConfig() {
  const raw = PropertiesService.getScriptProperties().getProperty("brand_config");
  return raw ? JSON.parse(raw) : {};
}

function saveConfig(brand) {
  PropertiesService.getScriptProperties().setProperty("brand_config", JSON.stringify(brand));
  return brand;
}

// ====================== PRODUCTOS / INVENTARIO ======================

function getProductosSheet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PRODUCTOS);
  if (!sheet) throw new Error('No se encontró la hoja "' + SHEET_PRODUCTOS + '"');
  return sheet;
}

function readProductRows() {
  const sheet = getProductosSheet();
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const colIndex = (label) => {
    const idx = headers.indexOf(label);
    if (idx === -1) throw new Error('No se encontró la columna "' + label + '" en PRODUCTOS');
    return idx;
  };

  const nameCol = colIndex(HEADER_MAP.name);
  const costCol = colIndex(HEADER_MAP.cost);
  const priceCol = colIndex(HEADER_MAP.price);
  const marginCol = headers.indexOf(HEADER_MAP.margin); // opcional, se recalcula si falta

  const sizeCols = {};
  SIZES.forEach((size) => {
    const ventasLabel = size + " " + HEADER_MAP.sizeVentasSuffix;
    const totalLabel = size + " " + HEADER_MAP.sizeTotalSuffix;
    sizeCols[size] = {
      ventas: headers.indexOf(ventasLabel),
      total: headers.indexOf(totalLabel),
    };
  });

  return { sheet, values, headers, nameCol, costCol, priceCol, marginCol, sizeCols };
}

function listProducts() {
  const { values, nameCol, costCol, priceCol, marginCol, sizeCols } = readProductRows();
  const products = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const name = row[nameCol];
    if (!name) continue;

    const cost = Number(row[costCol]) || 0;
    const price = Number(row[priceCol]) || 0;
    const margin = marginCol !== -1 ? Number(row[marginCol]) : price - cost;

    const stockBySize = {};
    let lowStock = false;
    SIZES.forEach((size) => {
      const cols = sizeCols[size];
      if (cols.ventas === -1) return; // este producto no usa esta talla
      const sold = Number(row[cols.ventas]) || 0;
      // El Sheet original acumula ventas, no stock disponible. El stock
      // mostrado aquí es un proxy (ventas acumuladas) hasta que el
      // cliente confirme de dónde sale el stock inicial real (riesgo
      // abierto en el kickoff, sección 8).
      stockBySize[size] = sold;
      if (sold <= LOW_STOCK_THRESHOLD) lowStock = true;
    });

    products.push({
      id: name,
      name,
      cost,
      price,
      margin,
      stockBySize,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      lowStock,
      rowIndex: r + 1, // fila real en el Sheet (1-based), usada por adjustStock
    });
  }
  return products;
}

function adjustStock({ productId, size, delta, reason }) {
  const { sheet, values, nameCol, sizeCols } = readProductRows();
  const cols = sizeCols[size];
  if (!cols || cols.ventas === -1) throw new Error("Talla no válida para este producto: " + size);

  let targetRow = -1;
  for (let r = 1; r < values.length; r++) {
    if (values[r][nameCol] === productId) {
      targetRow = r + 1; // 1-based para getRange
      break;
    }
  }
  if (targetRow === -1) throw new Error("Producto no encontrado: " + productId);

  const cell = sheet.getRange(targetRow, cols.ventas + 1);
  const current = Number(cell.getValue()) || 0;
  const updated = current + Number(delta);
  cell.setValue(updated);

  logStockAdjustment({ productId, size, delta: Number(delta), reason, date: new Date().toISOString() });
  return { productId, size, newValue: updated };
}

function logStockAdjustment(entry) {
  const key = "stock_adjustments_log";
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty(key);
  const log = raw ? JSON.parse(raw) : [];
  log.push(entry);
  // Mantiene solo los últimos 200 ajustes para no acercarse al límite de 9KB
  props.setProperty(key, JSON.stringify(log.slice(-200)));
}

// ====================== VENTAS (detalle en PropertiesService) ======================

function salesKey(month) {
  return "ventas_" + month; // ej. ventas_2026_06
}

function listSales(month) {
  const raw = PropertiesService.getScriptProperties().getProperty(salesKey(month));
  return raw ? JSON.parse(raw) : [];
}

function createSale(sale) {
  const month = sale.date.slice(0, 7).replace("-", "_"); // "2026-06" -> "2026_06"
  const key = salesKey(month);
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty(key);
  const sales = raw ? JSON.parse(raw) : [];

  const newSale = { ...sale, id: Utilities.getUuid(), month };
  sales.push(newSale);
  props.setProperty(key, JSON.stringify(sales));

  applySaleToSheet(sale, 1); // descuenta stock / acumula venta en PRODUCTOS
  updateResumenVentas(sale);

  return newSale;
}

function voidSale(saleId) {
  const props = PropertiesService.getScriptProperties();
  const keys = props.getKeys().filter((k) => k.indexOf("ventas_") === 0);

  for (const key of keys) {
    const sales = JSON.parse(props.getProperty(key));
    const idx = sales.findIndex((s) => s.id === saleId);
    if (idx === -1) continue;

    const [removed] = sales.splice(idx, 1);
    props.setProperty(key, JSON.stringify(sales));
    applySaleToSheet(removed, -1); // revierte el efecto en PRODUCTOS
    updateResumenVentas(removed, -1);
    return { voided: true, saleId };
  }
  throw new Error("Venta no encontrada: " + saleId);
}

function applySaleToSheet(sale, direction) {
  // direction: 1 para registrar, -1 para anular
  try {
    adjustStock({
      productId: sale.productId,
      size: sale.size,
      delta: direction * sale.quantity,
      reason: direction === 1 ? "Venta registrada" : "Venta anulada",
    });
  } catch (err) {
    // Si la talla no existe como columna para ese producto, no se
    // bloquea el registro de la venta (el detalle ya quedó guardado).
    Logger.log("No se pudo reflejar en PRODUCTOS: " + err.message);
  }
}

function updateResumenVentas(sale, direction = 1) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_RESUMEN);
  if (!sheet) return; // hoja opcional; no se crea si no existe

  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const dateCol = headers.indexOf("Fecha");
  const unitsCol = headers.indexOf("Unidades totales vendidas");
  const totalCol = headers.indexOf("Total vendido");
  if (dateCol === -1 || unitsCol === -1 || totalCol === -1) return;

  const saleDate = sale.date.slice(0, 10);
  for (let r = 1; r < values.length; r++) {
    const rowDate = values[r][dateCol];
    const rowDateStr = rowDate instanceof Date ? rowDate.toISOString().slice(0, 10) : rowDate;
    if (rowDateStr === saleDate) {
      const unitsCell = sheet.getRange(r + 1, unitsCol + 1);
      const totalCell = sheet.getRange(r + 1, totalCol + 1);
      unitsCell.setValue((Number(unitsCell.getValue()) || 0) + direction * sale.quantity);
      totalCell.setValue((Number(totalCell.getValue()) || 0) + direction * sale.total);
      return;
    }
  }
  if (direction === 1) {
    sheet.appendRow([saleDate, sale.quantity, sale.total]);
  }
}

// ====================== FINANZAS ======================

function getFinanceSummary(period) {
  const months = monthsForPeriod(period);
  const props = PropertiesService.getScriptProperties();
  let allSales = [];
  months.forEach((m) => {
    const raw = props.getProperty(salesKey(m));
    if (raw) allSales = allSales.concat(JSON.parse(raw));
  });
  allSales = filterByPeriod(allSales, period);

  const totalSales = allSales.reduce((sum, s) => sum + s.total, 0);

  const { values, nameCol, costCol, priceCol } = readProductRows();
  const costByProduct = {};
  for (let r = 1; r < values.length; r++) {
    const name = values[r][nameCol];
    if (!name) continue;
    costByProduct[name] = { cost: Number(values[r][costCol]) || 0, price: Number(values[r][priceCol]) || 0 };
  }

  let totalProfit = 0;
  let marginSum = 0;
  let marginCount = 0;
  const byProductMap = {};

  allSales.forEach((s) => {
    const info = costByProduct[s.productId] || { cost: 0, price: s.unitPrice };
    const profit = (s.unitPrice - info.cost) * s.quantity;
    totalProfit += profit;
    if (info.price) {
      marginSum += ((info.price - info.cost) / info.price) * 100;
      marginCount += 1;
    }
    byProductMap[s.productName] = (byProductMap[s.productName] || 0) + s.total;
  });

  const byProduct = Object.entries(byProductMap)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 15);

  return {
    totalSales,
    totalProfit,
    avgMargin: marginCount ? marginSum / marginCount : 0,
    byProduct,
  };
}

function monthsForPeriod(period) {
  const now = new Date();
  const monthKey = (d) => d.getFullYear() + "_" + String(d.getMonth() + 1).padStart(2, "0");
  if (period === "month") return [monthKey(now)];
  // Para 7d/30d basta con revisar el mes actual y el anterior (cubre el borde de mes)
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return [monthKey(prev), monthKey(now)];
}

function filterByPeriod(sales, period) {
  const now = new Date();
  const days = period === "7d" ? 7 : period === "30d" ? 30 : null;
  if (!days) {
    return sales.filter((s) => {
      const d = new Date(s.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
  }
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return sales.filter((s) => new Date(s.date) >= cutoff);
}
