import { APPS_SCRIPT_URL } from "./api";

/**
 * Obtiene la URL de la API desde diferentes fuentes
 * Prioridad: Backend > localStorage > APPS_SCRIPT_URL > variable de entorno
 */
export function getApiUrl() {
  // 1. Intentar obtener desde el backend (configuración global)
  const backendUrl = sessionStorage.getItem("api_url_backend");
  if (backendUrl && backendUrl.trim() !== "") {
    return backendUrl.trim();
  }

  // 2. Intentar obtener desde localStorage (fallback local)
  const storedUrl = localStorage.getItem("apps_script_url");
  if (storedUrl && storedUrl.trim() !== "") {
    return storedUrl.trim();
  }

  // 3. Usar la URL definida en el archivo (desarrollo)
  if (APPS_SCRIPT_URL && APPS_SCRIPT_URL.trim() !== "") {
    return APPS_SCRIPT_URL.trim();
  }

  // 4. Usar variable de entorno (producción)
  if (import.meta.env && import.meta.env.VITE_APPS_SCRIPT_URL) {
    return import.meta.env.VITE_APPS_SCRIPT_URL.trim();
  }

  // 5. Si no hay URL configurada, retornar null
  return null;
}

/**
 * Sincroniza la URL con el backend
 * Esta función debe llamarse después de cargar la configuración
 */
export function syncApiUrlFromConfig(config) {
  if (!config) return;

  if (config.apiUrl && config.apiUrl.trim() !== "") {
    sessionStorage.setItem("api_url_backend", config.apiUrl.trim());
    localStorage.setItem("apps_script_url", config.apiUrl.trim());
  } else {
    sessionStorage.removeItem("api_url_backend");
  }
}

/**
 * Guarda la URL de la API en el backend (PropertiesService)
 */
export async function saveApiUrlToBackend(url, callAppsScript) {
  console.log("💾 [API] Guardando URL en backend:", url);
  try {
    const configResponse = await callAppsScript("getConfig");
    console.log("📦 [API] Config actual recibida:", configResponse);
    
    const payload = {
      ...configResponse,
      apiUrl: url || "",
    };
    console.log("📤 [API] Guardando configuración con nueva URL");

    await callAppsScript("saveConfig", {
      method: "POST",
      payload,
    });

    if (url && url.trim() !== "") {
      sessionStorage.setItem("api_url_backend", url.trim());
      localStorage.setItem("apps_script_url", url.trim());
      console.log("✅ [API] URL guardada en sessionStorage y localStorage");
    } else {
      sessionStorage.removeItem("api_url_backend");
      localStorage.removeItem("apps_script_url");
      console.log("🗑️ [API] URL removida de storage");
    }

    return true;
  } catch (error) {
    console.error("❌ [API] Error guardando URL en el backend:", error);
    if (url && url.trim() !== "") {
      localStorage.setItem("apps_script_url", url.trim());
      console.log("⚠️ [API] URL guardada solo en localStorage (fallback)");
    } else {
      localStorage.removeItem("apps_script_url");
    }
    throw new Error("No se pudo guardar la URL en el servidor. Se guardó localmente.");
  }
}