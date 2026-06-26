import { NavLink, Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  LineChart, 
  Settings, 
  Moon, 
  Sun, 
  Laptop,
  Sparkles,
  Globe,
  GlobeLock,
  Ban,
  WifiOff
} from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/ventas", label: "Ventas", icon: ShoppingCart },
  { to: "/inventario", label: "Inventario", icon: Package },
  { to: "/finanzas", label: "Finanzas", icon: LineChart },
  { to: "/configuracion", label: "Configuración", icon: Settings },
];

const SCHEME_OPTIONS = [
  { value: "light", icon: Sun, label: "Claro" },
  { value: "dark", icon: Moon, label: "Oscuro" },
  { value: "system", icon: Laptop, label: "Sistema" },
];

export function AppShell() {
  const { companyName, logoUrl, colorScheme, setColorScheme } = useTheme();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    
    const originalError = console.error;
    console.error = (...args) => {
      setHasError(true);
      originalError.apply(console, args);
      setTimeout(() => setHasError(false), 5000);
    };

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      console.error = originalError;
    };
  }, []);

  const getStatusIcon = () => {
    if (!isOnline) return { icon: WifiOff, className: "text-destructive", label: "Sin conexión" };
    if (hasError) return { icon: Ban, className: "text-amber-500", label: "Error detectado" };
    return { icon: Globe, className: "text-emerald-500", label: "Sistema operativo" };
  };

  const StatusIcon = getStatusIcon();

  const getInitial = (name) => {
    if (!name) return "";
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border/60 bg-card/80 backdrop-blur-md px-4 md:px-6 shadow-sm">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt={companyName} className="h-8 w-8 rounded-lg object-cover shadow-sm ring-1 ring-border/20" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/70 text-sm font-bold text-primary-foreground shadow-sm">
              {getInitial(companyName || "CRUD")}
            </div>
          )}
          <span className="text-lg font-semibold tracking-tight">{companyName || "CRUD"}</span>
        </div>
        
        <div className="flex items-center gap-3">
          <div 
            className="group relative flex items-center rounded-full transition-all duration-300 hover:scale-105 cursor-help"
            title={StatusIcon.label}
          >
            <StatusIcon.icon className={cn(
              "h-5 w-5 transition-all duration-500",
              StatusIcon.className,
              isOnline && !hasError ? "" : "animate-none"
            )} />
          </div>

          <div className="flex items-center gap-1 rounded-full border border-border/40 bg-muted/20 p-0.5 shadow-inner">
            {SCHEME_OPTIONS.map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => setColorScheme(value)}
                className={cn(
                  "relative rounded-full p-1.5 transition-all duration-300",
                  "hover:scale-110 hover:shadow-md",
                  "focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-1",
                  colorScheme === value 
                    ? "bg-primary text-primary-foreground shadow-lg scale-105" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                <Icon className={cn(
                  "h-4 w-4 transition-transform duration-300",
                  colorScheme === value ? "scale-110" : "scale-100"
                )} />
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <nav className="sticky top-16 hidden h-[calc(100vh-4rem)] w-56 shrink-0 flex-col gap-1 border-r border-border/60 bg-card/30 p-3 backdrop-blur-sm md:flex">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-300",
                  "hover:bg-muted/50 hover:scale-[1.02]",
                  isActive 
                    ? "bg-primary/10 text-primary shadow-sm" 
                    : "text-foreground hover:text-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-sm" />
                  )}
                  <div className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-300",
                    isActive 
                      ? "bg-primary text-primary-foreground shadow-md scale-105" 
                      : "bg-transparent text-muted-foreground group-hover:text-foreground group-hover:scale-105"
                  )}>
                    <Icon className={cn(
                      "h-4 w-4 transition-transform duration-300",
                      isActive ? "scale-110" : "group-hover:scale-110"
                    )} />
                  </div>
                  <span className={cn(
                    "transition-all duration-300",
                    isActive ? "font-semibold" : "font-medium"
                  )}>
                    {label}
                  </span>
                  {isActive && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 animate-pulse">
                      <Sparkles className="h-3 w-3 text-primary/60" />
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      <nav className="sticky bottom-0 z-40 border-t border-border/60 bg-card/90 backdrop-blur-md px-1.5 py-1 md:hidden shadow-lg">
        <div className="flex items-center justify-around">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "group relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 px-1 transition-all duration-300",
                  "hover:bg-muted/30 hover:scale-105",
                  isActive 
                    ? "text-primary" 
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute -top-1 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-primary shadow-sm" />
                  )}
                  <div className={cn(
                    "relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-300",
                    isActive 
                      ? "bg-primary/10 scale-110 shadow-sm" 
                      : "group-hover:bg-muted/20 group-hover:scale-105"
                  )}>
                    <Icon className={cn(
                      "h-5 w-5 transition-all duration-300",
                      isActive ? "scale-110 text-primary" : "text-current group-hover:scale-110"
                    )} />
                    {isActive && (
                      <span className="absolute -inset-0.5 rounded-xl bg-primary/5 blur-sm" />
                    )}
                  </div>
                  <span className={cn(
                    "text-[10px] font-medium transition-all duration-300",
                    isActive ? "text-primary font-semibold" : "text-muted-foreground group-hover:text-foreground"
                  )}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <footer className="hidden border-t border-border/60 bg-card/50 px-6 py-2.5 text-center text-xs text-muted-foreground backdrop-blur-sm md:block">
        <span className="flex items-center justify-center gap-2">
          <span className="opacity-60">{companyName || "CRUD"}</span>
          <span className="opacity-30">·</span>
          <span className="opacity-60">Sistema de Ventas, Inventario y Finanzas</span>
        </span>
      </footer>
    </div>
  );
}