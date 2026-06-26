import { getApiUrl, APPS_SCRIPT_URL } from "./api";

/**
 * Llama a la Web App de Apps Script
 */
export async function callAppsScript(
  action, 
  { method = "GET", payload, customUrl, useLocalUrl = false } = {}
) {
  let baseUrl = customUrl;

  if (!baseUrl && !useLocalUrl) {
    baseUrl = getApiUrl();
  } else if (!baseUrl && useLocalUrl) {
    baseUrl = localStorage.getItem("apps_script_url");
  }

  if (!baseUrl && APPS_SCRIPT_URL) {
    baseUrl = APPS_SCRIPT_URL;
  }

  if (!baseUrl) {
    console.error("❌ [API] Falta configurar la URL de la Web App");
    throw new Error(
      "Falta configurar la URL de la Web App. Ve a Configuración > Sistema para configurarla."
    );
  }

  try {
    const url = new URL(baseUrl);
    url.searchParams.set("action", action);
    console.log(`📡 [API] ${method} - Acción: ${action}`);
    console.log(`🔗 [API] URL completa:`, url.toString());
    if (method === "POST" && payload) {
      console.log(`📤 [API] Payload enviado:`, payload);
    }

    const fetchOptions = {
      method,
      headers: {
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(15000),
    };

    if (method === "POST") {
      fetchOptions.headers["Content-Type"] = "text/plain;charset=utf-8";
      fetchOptions.body = JSON.stringify(payload ?? {});
    }

    const response = await fetch(url.toString(), fetchOptions);
    console.log(`📨 [API] Respuesta HTTP ${response.status} para acción "${action}"`);

    if (!response.ok) {
      let errorMessage = `Error de API (${response.status}) en acción "${action}"`;
      
      try {
        const errorData = await response.json();
        if (errorData?.error) {
          errorMessage = errorData.error;
        }
      } catch {
        // Si no se puede parsear JSON, usar el mensaje por defecto
      }
      
      console.error(`❌ [API] Error HTTP ${response.status}:`, errorMessage);
      throw new Error(errorMessage);
    }

    let data;
    try {
      data = await response.json();
      console.log(`📦 [API] Data recibida para "${action}":`, data);
    } catch (parseError) {
      console.error(`❌ [API] Error parseando JSON para "${action}":`, parseError);
      throw new Error("La respuesta del servidor no es un JSON válido");
    }

    if (data && data.ok === false) {
      console.error(`❌ [API] Backend error en "${action}":`, data.error);
      throw new Error(data.error || `La acción "${action}" falló en el backend`);
    }

    console.log(`✅ [API] Acción "${action}" completada exitosamente`);
    return data?.data ?? data;
  } catch (error) {
    console.error(`❌ [API] Error en callAppsScript("${action}"):`, error);
    if (error.name === "TimeoutError") {
      throw new Error("Tiempo de espera agotado. El servidor no responde.");
    }
    if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
      throw new Error(
        "No se pudo conectar al servidor. Verifica que la URL sea correcta y que tengas conexión a internet."
      );
    }
    throw error;
  }
}