import { useState } from "react";

/**
 * URL fija y única de producción para la Web App de Google Apps Script.
 */
export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxhfVBZvu14hHUjWLGmKFDcvbTO2KopVN5xoND1sg1YkuMoYP5oRT_H2HXWCgFjRpmY/exec";


/**
 * Acciones soportadas en exclusiva por el Backend transaccional.
 */
export const API_ACTIONS = {
  GET_CONFIG: "getConfig",
  SAVE_CONFIG: "saveConfig",
  LIST_PRODUCTS: "listProducts",
  ADJUST_STOCK: "adjustStock",
  LIST_SALES: "listSales",
  CREATE_SALE: "createSale",
  VOID_SALE: "voidSale",
  GET_FINANCE_SUMMARY: "getFinanceSummary",
};

/**
 * Getter de abstracción simple para obtener el punto de entrada activo.
 */
export function getApiUrl() {
  return APPS_SCRIPT_URL;
}

/**
 * Orquestador central de peticiones HTTP hacia Google Apps Script (V8 Engine).
 * Diseñado específicamente para evadir bloqueos de CORS causados por redirecciones 302 de Google.
 * * @param {string} action - Acción requerida por el backend (vía query params).
 * @param {Object} options - Parámetros de configuración del request.
 * @param {string} options.method - Método HTTP: "GET" o "POST".
 * @param {Object} options.payload - Datos serializables que se enviarán en el body (Solo POST).
 * @param {string} options.customUrl - Sobrescribe la URL base (útil para pruebas de conexión dinámicas).
 */
export async function callAppsScript(action, { method = "GET", payload, customUrl } = {}) {
  const baseUrl = customUrl || APPS_SCRIPT_URL;

  if (!baseUrl) {
    throw new Error("No hay URL configurada para la API");
  }

  try {
    const url = new URL(baseUrl);
    url.searchParams.set("action", action);

    // REGLA DE ORO: Los GET a Apps Script NO deben llevar cabeceras personalizadas para evitar bloqueos CORS en el redirect 302
    const fetchOptions = {
      method,
      signal: AbortSignal.timeout(15000),
    };

    if (method === "POST") {
      // Usar text/plain evita que el navegador envíe una petición Preflight OPTIONS (CORS No-Op en Google)
      fetchOptions.headers = {
        "Content-Type": "text/plain;charset=utf-8"
      };
      fetchOptions.body = JSON.stringify(payload ?? {});
    }

    const response = await fetch(url.toString(), fetchOptions);

    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: Error de comunicación en la acción "${action}"`);
    }

    const data = await response.json();

    if (data && data.ok === false) {
      throw new Error(data.error || `La acción "${action}" falló en el backend`);
    }

    // Retorna la data desempaquetada directamente
    return data?.data ?? data;
  } catch (error) {
    console.error(`[API Failure] Acción: ${action} | Detalle:`, error.message);
    
    if (error.name === "TimeoutError") {
      throw new Error("Tiempo de espera agotado (15s). El backend de Google Apps Script tardó demasiado en responder.");
    }
    if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
      throw new Error("Error de red o bloqueo de CORS. Asegúrate de que el script esté desplegado como 'Cualquier persona'.");
    }
    throw error;
  }
}

/**
 * Valida de forma segura el estado de salud y respuesta estructural del backend.
 */
export async function testApiConnection(url) {
  const targetUrl = url || APPS_SCRIPT_URL;
  try {
    const data = await callAppsScript(API_ACTIONS.GET_CONFIG, { customUrl: targetUrl });
    return {
      connected: true,
      data,
      message: "Conexión exitosa con el Backend",
    };
  } catch (error) {
    throw new Error(error.message || "Error crítico en el test de comunicación de la API");
  }
}

/**
 * Diagnóstico modular paralelo que verifica el estado operativo de los submódulos clave del sistema.
 */
export async function checkApiActions(url) {
  const targetUrl = url || APPS_SCRIPT_URL;
  const actionsToCheck = [
    API_ACTIONS.GET_CONFIG,
    API_ACTIONS.LIST_PRODUCTS,
    API_ACTIONS.LIST_SALES,
    API_ACTIONS.GET_FINANCE_SUMMARY
  ];

  const results = {};
  
  // Evaluamos de manera secuencial controlada para no saturar la cuota concurrente de Apps Script
  for (const action of actionsToCheck) {
    try {
      await callAppsScript(action, { customUrl: targetUrl });
      results[action] = true;
    } catch {
      results[action] = false;
    }
  }

  console.log("[Health Check] Diagnóstico de endpoints completado:", results);
  return results;
}

/**
 * Hook minimalista y utilitario para el consumo directo de la URL fija de producción en componentes React.
 */
export function useApiUrl() {
  const [apiUrl] = useState(APPS_SCRIPT_URL);
  return { apiUrl, isLoading: false };
}