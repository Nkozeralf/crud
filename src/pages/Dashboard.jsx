import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { 
  ShoppingCart, 
  Package, 
  LineChart as LineChartIcon, 
  Settings, 
  AlertTriangle, 
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Zap,
  Sparkles
} from "lucide-react";
import { LineChart, Line, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts } from "@/hooks/useProducts";
import { useSales } from "@/hooks/useSales";
import { formatCurrency } from "@/lib/utils";

const MODULE_TILES = [
  { 
    to: "/ventas", 
    label: "Ventas", 
    icon: ShoppingCart, 
    description: "Registrar venta e historial",
    gradient: "from-emerald-500/20 to-emerald-600/5",
    iconBg: "bg-emerald-500/20",
    iconColor: "text-emerald-500"
  },
  { 
    to: "/inventario", 
    label: "Inventario", 
    icon: Package, 
    description: "Stock por producto y talla",
    gradient: "from-blue-500/20 to-blue-600/5",
    iconBg: "bg-blue-500/20",
    iconColor: "text-blue-500"
  },
  { 
    to: "/finanzas", 
    label: "Finanzas", 
    icon: LineChartIcon, 
    description: "Márgenes y utilidad",
    gradient: "from-purple-500/20 to-purple-600/5",
    iconBg: "bg-purple-500/20",
    iconColor: "text-purple-500"
  },
  { 
    to: "/configuracion", 
    label: "Configuración", 
    icon: Settings, 
    description: "Marca y apariencia",
    gradient: "from-slate-500/20 to-slate-600/5",
    iconBg: "bg-slate-500/20",
    iconColor: "text-slate-500"
  },
];

const RANGE_OPTIONS = [7, 14, 30];

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function buildDailySeries(sales, days) {
  const totalsByDay = new Map();
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    totalsByDay.set(key, 0);
  }

  (sales ?? []).forEach((sale) => {
    const key = sale.fecha?.slice(0, 10);
    if (key && totalsByDay.has(key)) {
      totalsByDay.set(key, totalsByDay.get(key) + (Number(sale.total) || 0));
    }
  });

  return Array.from(totalsByDay.entries()).map(([date, total]) => ({ date, total }));
}

function StatusDot({ status }) {
  if (status === "none") return null;
  return (
    <span className="absolute -top-1 -right-1 h-3.5 w-3.5">
      <span className={`absolute inline-flex h-full w-full rounded-full ${status === "warning" ? "bg-amber-500" : "bg-emerald-500"} opacity-60 animate-ping`} />
      <span className={`relative inline-flex h-3.5 w-3.5 rounded-full ${status === "warning" ? "bg-amber-500" : "bg-emerald-500"} ring-2 ring-background`} />
    </span>
  );
}

export default function Dashboard() {
  const [rangeDays, setRangeDays] = useState(7);
  const { data: products, isLoading: loadingProducts } = useProducts();
  const { data: sales, isLoading: loadingSales } = useSales(currentMonthKey());

  const lowStockCount = useMemo(() => {
    if (!products) return 0;
    return products.filter((p) =>
      Object.values(p.tallas ?? {}).some((t) => {
        const total = Number(t?.total) || 0;
        return total > 0 && total <= 3;
      })
    ).length;
  }, [products]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const salesToday = useMemo(
    () => (sales ?? []).filter((s) => s.fecha?.slice(0, 10) === todayKey && !s.anulada),
    [sales, todayKey]
  );
  const totalToday = salesToday.reduce((sum, s) => sum + (Number(s.total) || 0), 0);

  const dailySeries = useMemo(() => buildDailySeries(sales, rangeDays), [sales, rangeDays]);
  const totalRange = dailySeries.reduce((sum, d) => sum + d.total, 0);
  const isUp = dailySeries.length > 1 && dailySeries[dailySeries.length - 1].total > dailySeries[0].total;

  const ventasModuleStatus = salesToday.length > 0 ? "success" : "none";
  const inventarioModuleStatus = lowStockCount > 0 ? "warning" : "none";

  // Última actualización: cuando se cargaron los datos
  const lastUpdate = useMemo(() => {
    if (!products && !sales) return null;
    return new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }, [products, sales]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Resumen del día y accesos a cada módulo.</p>
        </div>
        {lastUpdate && (
          <div 
            className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-full cursor-help"
            title={`Última sincronización de datos: ${lastUpdate}`}
          >
            <Sparkles className="h-3 w-3" />
            <span>Actualizado {lastUpdate}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/5 to-primary/10 shadow-sm">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Vendido hoy</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingSales ? (
              <Skeleton className="h-10 w-32" />
            ) : (
              <div className="flex items-end gap-3">
                <p className="text-3xl font-bold tracking-tight">{formatCurrency(totalToday)}</p>
                {totalToday > 0 && (
                  <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full">
                    <TrendingUp className="h-3 w-3" />
                    Hoy
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-slate-500/5 to-slate-500/10 shadow-sm">
          <div className="absolute top-0 right-0 w-32 h-32 bg-slate-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Actividad</CardTitle>
            <div className="flex gap-0.5 bg-background/50 rounded-full p-0.5">
              {RANGE_OPTIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-2.5 py-0.5 text-[10px] font-medium rounded-full transition-all ${
                    rangeDays === days 
                      ? "bg-primary text-primary-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {loadingSales ? (
              <Skeleton className="h-10 w-32" />
            ) : (
              <>
                <div className="flex items-end gap-3">
                  <p className="text-3xl font-bold tracking-tight">{formatCurrency(totalRange)}</p>
                  {dailySeries.length > 1 && (
                    <span className={`flex items-center gap-0.5 text-xs font-medium px-2 py-0.5 rounded-full ${isUp ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30' : 'text-rose-600 bg-rose-50 dark:bg-rose-950/30'}`}>
                      {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {isUp ? '+' : ''}{((dailySeries[dailySeries.length - 1].total - dailySeries[0].total) / (dailySeries[0].total || 1) * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
                <div className="mt-2 h-12 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailySeries}>
                      <Line
                        type="monotone"
                        dataKey="total"
                        stroke="currentColor"
                        className="text-primary"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-amber-500/5 to-amber-500/10 shadow-sm">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Alertas</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingProducts ? (
              <Skeleton className="h-10 w-32" />
            ) : lowStockCount > 0 ? (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold tracking-tight">{lowStockCount}</p>
                  <p className="text-xs text-muted-foreground">tallas con stock bajo</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-medium text-emerald-600 dark:text-emerald-400">Saludable</p>
                  <p className="text-xs text-muted-foreground">sin alertas activas</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {MODULE_TILES.map(({ to, label, icon: Icon, description, gradient, iconBg, iconColor }) => {
          const status = to === "/ventas" ? ventasModuleStatus : to === "/inventario" ? inventarioModuleStatus : "none";
          return (
            <Link key={to} to={to} className="group">
              <Card className={`relative border-0 bg-gradient-to-br ${gradient} shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-md active:scale-95`}>
                <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <StatusDot status={status} />
                <CardContent className="flex flex-col items-center gap-2.5 p-4 text-center">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconBg} transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg`}>
                    <Icon className={`h-6 w-6 ${iconColor}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{label}</p>
                    <p className="text-[10px] text-muted-foreground/70">{description}</p>
                  </div>
                  <div className="absolute bottom-2 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Zap className="h-3 w-3 text-primary/60" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}