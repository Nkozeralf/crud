/**
 * Acciones soportadas por el backend (Apps Script)
 */
export const API_ACTIONS = {
  // Configuración (PropertiesService)
  GET_CONFIG: "getConfig",
  SAVE_CONFIG: "saveConfig",

  // Productos / Inventario (Sheet PRODUCTOS)
  LIST_PRODUCTS: "listProducts",
  ADJUST_STOCK: "adjustStock",

  // Ventas (Sheet PRODUCTOS + PropertiesService detalle)
  LIST_SALES: "listSales",
  CREATE_SALE: "createSale",
  VOID_SALE: "voidSale",

  // Finanzas (Sheet PRODUCTOS + RESUMEN VENTAS)
  GET_FINANCE_SUMMARY: "getFinanceSummary",
};