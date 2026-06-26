import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { callAppsScript, API_ACTIONS, getApiUrl } from "@/config/api";
import { hexToHsl, hslToHex, isHexColor, normalizeHex } from "@/lib/colorUtils";

const DEFAULT_COLORS = {
  primary: "#E0001B",
  secondary: "#E0001B",
  accent: "#E0001B",
};

/**
 * Hook personalizado para gestionar la configuración de branding
 * Maneja:
 * - Carga de configuración desde el backend
 * - Guardado de configuración
 * - Transformación HEX/HSL para inputs y backend
 * - Estados de loading
 */
export function useBrandingConfig() {
  const queryClient = useQueryClient();
  const [apiUrl, setApiUrl] = useState("");
  const [apiStatus, setApiStatus] = useState("unknown");
  const [statusMessage, setStatusMessage] = useState("");
  const [isTestingApi, setIsTestingApi] = useState(false);
  const [actionStatus, setActionStatus] = useState({});
  const [isSavingApiUrl, setIsSavingApiUrl] = useState(false);

  // Query para obtener configuración
  const { data: config, isLoading: isLoadingConfig } = useQuery({
    queryKey: ["config"],
    queryFn: () => callAppsScript(API_ACTIONS.GET_CONFIG),
    staleTime: 5 * 60 * 1000,
  });

  // Mutation para guardar configuración
  const saveConfig = useMutation({
    mutationFn: (brand) =>
      callAppsScript(API_ACTIONS.SAVE_CONFIG, { method: "POST", payload: brand }),
    onSuccess: (_, brand) => {
      queryClient.setQueryData(["config"], brand);
    },
  });

  // Estado local para el formulario
  const [companyName, setCompanyName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [fontFamily, setFontFamily] = useState("");
  const [colors, setColors] = useState(DEFAULT_COLORS);

  // Cargar configuración cuando esté disponible
  useEffect(() => {
    if (!config) return;

    setCompanyName(config.companyName ?? "");
    setLogoUrl(config.logoUrl ?? "");
    setFontFamily(config.fontFamily ?? "");

    // Convertir colores HSL del backend a HEX para los inputs
    if (config.colors) {
      const hexColors = {};
      Object.entries(config.colors).forEach(([key, hslValue]) => {
        if (hslValue && typeof hslValue === "string") {
          const hex = hslToHex(hslValue);
          hexColors[key] = hex || DEFAULT_COLORS[key];
        } else {
          hexColors[key] = DEFAULT_COLORS[key];
        }
      });
      setColors(hexColors);
    }

    // Configurar URL de API
    if (config.apiUrl) {
      const url = config.apiUrl;
      setApiUrl(url);
      //syncApiUrlFromConfig({ apiUrl: url });
      testConnection(url);
    } else {
      const savedUrl = getApiUrl();
      if (savedUrl) {
        setApiUrl(savedUrl);
        testConnection(savedUrl);
      }
    }
  }, [config]);

  // Función para probar conexión
  const testConnection = useCallback(async (url) => {
    if (!url) return;

    setIsTestingApi(true);
    setApiStatus("testing");
    setStatusMessage("Verificando conexión...");

    try {
      const result = await callAppsScript(API_ACTIONS.GET_CONFIG, { customUrl: url });
      setApiStatus("connected");
      setStatusMessage("Conexión exitosa");
      
      const actions = await checkActions(url);
      setActionStatus(actions);
    } catch (error) {
      setApiStatus("error");
      setStatusMessage(error.message || "Error de conexión");
    } finally {
      setIsTestingApi(false);
    }
  }, []);

  // Función para verificar acciones
  const checkActions = async (url) => {
    const actionsToCheck = [
      { action: API_ACTIONS.GET_CONFIG, label: "Configuración" },
      { action: API_ACTIONS.LIST_PRODUCTS, label: "Productos" },
      { action: API_ACTIONS.LIST_SALES, label: "Ventas" },
      { action: API_ACTIONS.GET_FINANCE_SUMMARY, label: "Finanzas" },
    ];

    const results = {};

    for (const { action, label } of actionsToCheck) {
      try {
        const urlObj = new URL(url);
        urlObj.searchParams.set("action", action);

        const response = await fetch(urlObj.toString(), {
          method: "GET",
          headers: { "Accept": "application/json" },
          signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
          results[action] = false;
          continue;
        }

        const data = await response.json();
        results[action] = data?.ok !== false;
      } catch {
        results[action] = false;
      }
    }

    return results;
  };

  // Handler para probar conexión manualmente
  const handleTestConnection = async () => {
    if (!apiUrl) {
      toast.error("Ingresa una URL primero");
      return;
    }

    await testConnection(apiUrl);
    if (apiStatus === "connected") {
      toast.success("Conexión verificada correctamente");
    } else {
      toast.error("Error al conectar con la API");
    }
  };

  // Handler para guardar URL de API
  const handleSaveApiUrl = async () => {
    if (!apiUrl) {
      toast.error("Ingresa una URL válida");
      return;
    }

    setIsSavingApiUrl(true);
    try {
      // Guardar URL en el backend
      const configResponse = await callAppsScript(API_ACTIONS.GET_CONFIG);
      const payload = {
        ...configResponse,
        apiUrl: apiUrl,
      };

      await callAppsScript(API_ACTIONS.SAVE_CONFIG, {
        method: "POST",
        payload,
      });

      // Actualizar almacenamiento local
      syncApiUrlFromConfig({ apiUrl });
      
      toast.success("URL de API guardada correctamente");
      await testConnection(apiUrl);
    } catch (error) {
      toast.error(error.message || "Error al guardar la URL de la API");
    } finally {
      setIsSavingApiUrl(false);
    }
  };

  // Handler para enviar formulario
  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      // Convertir colores HEX a HSL para guardar en backend
      const hslColors = {};
      Object.entries(colors).forEach(([key, hexValue]) => {
        const normalizedHex = normalizeHex(hexValue);
        if (isHexColor(normalizedHex)) {
          const hsl = hexToHsl(normalizedHex);
          hslColors[key] = hsl || normalizedHex;
        } else {
          hslColors[key] = normalizedHex;
        }
      });

      await saveConfig.mutateAsync({
        companyName,
        logoUrl,
        fontFamily,
        colors: hslColors,
        apiUrl,
      });

      toast.success("Configuración guardada correctamente");
    } catch (error) {
      toast.error(error.message || "Error al guardar la configuración");
    }
  };

  // Actualizar color individual (recibe HEX, actualiza estado local)
  const updateColor = useCallback((key, hexValue) => {
    const normalizedHex = normalizeHex(hexValue);
    if (isHexColor(normalizedHex)) {
      setColors((prev) => ({ ...prev, [key]: normalizedHex }));
    }
  }, []);

  return {
    // Datos
    config,
    companyName,
    logoUrl,
    fontFamily,
    colors,
    apiUrl,
    apiStatus,
    statusMessage,
    actionStatus,
    
    // Estados de loading
    isLoadingConfig,
    isTestingApi,
    isSavingApiUrl,
    
    // Setters
    setCompanyName,
    setLogoUrl,
    setFontFamily,
    setColors,
    setApiUrl,
    updateColor,
    
    // Handlers
    handleSubmit,
    handleTestConnection,
    handleSaveApiUrl,
    
    // Mutaciones
    saveConfig,
  };
}