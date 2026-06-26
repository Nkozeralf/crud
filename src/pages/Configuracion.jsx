import { useMemo } from "react";
import { toast } from "sonner";
import { 
  Building2, 
  Palette, 
  Server, 
  Database, 
  ShieldCheck, 
  Activity,
  CheckCircle2,
  XCircle,
  Loader2,
  Link2,
} from "lucide-react";

import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

import { useBrandingConfig } from "@/hooks/useBrandingConfig";

const COLOR_FIELDS = [
  { key: "primary", label: "Color primario" },
  { key: "secondary", label: "Color secundario" },
  { key: "accent", label: "Color de acento" },
];

const API_CONNECTION_STATUS = {
  UNKNOWN: "unknown",
  CONNECTED: "connected",
  ERROR: "error",
  TESTING: "testing",
};

export default function Configuracion() {
  const {
    config,
    companyName,
    logoUrl,
    fontFamily,
    colors,
    apiUrl,
    apiStatus,
    statusMessage,
    actionStatus,
    isLoadingConfig,
    isTestingApi,
    isSavingApiUrl,
    setCompanyName,
    setLogoUrl,
    setFontFamily,
    setColors,
    setApiUrl,
    handleSubmit,
    handleTestConnection,
    handleSaveApiUrl,
  } = useBrandingConfig();

  const getStatusBadge = useMemo(() => {
    const statusConfig = {
      [API_CONNECTION_STATUS.CONNECTED]: {
        icon: CheckCircle2,
        label: "Conectado",
        className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
      },
      [API_CONNECTION_STATUS.ERROR]: {
        icon: XCircle,
        label: "Error",
        className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800"
      },
      [API_CONNECTION_STATUS.TESTING]: {
        icon: Loader2,
        label: "Verificando...",
        className: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800"
      },
      [API_CONNECTION_STATUS.UNKNOWN]: {
        icon: Activity,
        label: "Sin conexión",
        className: "bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-800"
      }
    };

    const status = statusConfig[apiStatus] || statusConfig[API_CONNECTION_STATUS.UNKNOWN];
    const Icon = status.icon;

    return (
      <Badge variant="outline" className={`gap-1.5 px-3 py-1 ${status.className}`}>
        <Icon className={`h-3 w-3 ${apiStatus === API_CONNECTION_STATUS.TESTING ? "animate-spin" : ""}`} />
        {status.label}
      </Badge>
    );
  }, [apiStatus]);

  if (isLoadingConfig) {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs items={[{ label: "Configuración" }]} />
        <h1 className="text-2xl font-semibold">Configuración</h1>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-[500px] w-full" />
          <Skeleton className="h-[500px] w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: "Configuración" }]} />
      <h1 className="text-2xl font-semibold">Configuración del Sistema</h1>

      <div className="grid gap-6 md:grid-cols-2">
        {/* SECCIÓN 1: IDENTIDAD VISUAL */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Identidad Visual</CardTitle>
            </div>
            <CardDescription>
              Personaliza la apariencia de tu sistema. Los cambios se aplican inmediatamente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="companyName">Nombre de empresa</Label>
                <Input
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Mi Empresa"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="logoUrl">URL del logo</Label>
                <Input
                  id="logoUrl"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://ejemplo.com/logo.png"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="fontFamily">Tipografía</Label>
                <Input
                  id="fontFamily"
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  placeholder="Inter, system-ui, sans-serif"
                  disabled
                />
              </div>

              <div className="my-2 border-t border-border" />

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Palette className="h-4 w-4 text-muted-foreground" />
                  <span>Paleta de colores</span>
                </div>
                {COLOR_FIELDS.map(({ key, label }) => (
                  <div key={key} className="flex flex-col gap-1.5">
                    <Label htmlFor={key}>{label}</Label>
                    <div className="flex items-center gap-2">
                      <input
                        id={key}
                        type="color"
                        value={colors[key] ?? "#E0001B"}
                        onChange={(e) => setColors((c) => ({ ...c, [key]: e.target.value }))}
                        className="h-10 w-12 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                      />
                      <Input
                        value={colors[key] ?? ""}
                        onChange={(e) => setColors((c) => ({ ...c, [key]: e.target.value }))}
                        placeholder="#E0001B"
                        className="flex-1"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Button 
                type="submit" 
                size="lg" 
                className="w-full mt-2" 
                disabled={isSavingApiUrl}
              >
                {isSavingApiUrl ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  "Guardar configuración"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* SECCIÓN 2: SISTEMA / API */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Configuración del Sistema</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge}
              </div>
            </div>
            <CardDescription>
              Configura la conexión con el backend y verifica el estado de los servicios.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="apiUrl" className="flex items-center gap-2">
                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                URL del Backend (Apps Script)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="apiUrl"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="flex-1 font-mono text-sm"
                  disabled 
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSaveApiUrl}
                  disabled={isSavingApiUrl || !apiUrl}
                >
                  {isSavingApiUrl ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Guardar"
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                La URL de tu Web App desplegada en Google Apps Script
              </p>
            </div>

            {apiStatus === API_CONNECTION_STATUS.ERROR && (
              <div className="rounded-lg border border-red-200 bg-red-500/10 p-4 dark:border-red-800">
                <p className="text-xs text-red-700 dark:text-red-400">
                  {statusMessage}
                </p>
              </div>
            )}

            {apiStatus === API_CONNECTION_STATUS.CONNECTED && (
              <div className="space-y-3">
                <div className="border-t border-border" />
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Database className="h-4 w-4 text-muted-foreground" />
                    <span>Estado de operaciones</span>
                  </div>
                  <div className="grid gap-1.5">
                    {Object.entries(actionStatus).map(([action, isOk]) => (
                      <div key={action} className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-1.5 text-sm">
                        <span className="font-mono text-xs">{action}</span>
                        <Badge variant={isOk ? "default" : "destructive"} className="gap-1">
                          {isOk ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {isOk ? "OK" : "Error"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={isTestingApi || !apiUrl}
                className="gap-2"
              >
                {isTestingApi ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4" />
                    Probar conexión
                  </>
                )}
              </Button>
            </div>
          </CardContent>
          
          {/* Footer */}
          <div className="border-t bg-muted/30 px-6 py-3 rounded-b-lg">
            <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Conexión segura
              </span>
              <span className="font-mono text-[10px]">v1.0.0</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}