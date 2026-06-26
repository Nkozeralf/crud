import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { 
  Search, 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  SlidersHorizontal, 
  LayoutGrid,
  Table,
  AlertCircle,
  Filter,
  X
} from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useProducts, useAdjustStock, SIZES } from "@/hooks/useProducts";
import { useProductIcon } from "@/services/productIconService";

const ITEMS_PER_PAGE = 20;

const KPICard = ({ label, value, icon: Icon, color = "text-foreground" }) => (
  <div className="bg-card border border-border/60 rounded-lg p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold mt-1">{value}</p>
      </div>
      <Icon className={`h-5 w-5 ${color}`} />
    </div>
  </div>
);

const StockBadge = ({ stock, threshold = 3 }) => {
  if (stock === 0) {
    return (
      <Badge variant="destructive" className="gap-1">
        <AlertCircle className="h-3 w-3" />
        {stock}
      </Badge>
    );
  }
  if (stock <= threshold) {
    return (
      <Badge 
        variant="outline" 
        className="gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
      >
        <AlertTriangle className="h-3 w-3" />
        {stock}
      </Badge>
    );
  }
  return <Badge variant="outline" className="font-mono">{stock}</Badge>;
};

// Punto de color del producto (swatch). Borde siempre visible en ambos temas,
// así un producto blanco o negro nunca se confunde con el fondo de la página.
const ColorSwatch = ({ swatch, size = "h-3 w-3" }) => {
  if (!swatch) return null;
  return (
    <span
      className={`inline-block ${size} rounded-full border-2 border-border shrink-0 ${swatch.dot}`}
      title="Color del producto"
    />
  );
};

export default function Inventario() {
  const { data: products, isLoading } = useProducts();
  const adjustStock = useAdjustStock();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [isMobile, setIsMobile] = useState(false);
  const [adjusting, setAdjusting] = useState(null);
  const [delta, setDelta] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({ color: null, category: null });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setViewMode("grid");
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Extraer colores y categorías automáticamente de los datos
  const availableFilters = useMemo(() => {
    if (!products) return { colors: [], categories: [] };
    
    const colors = new Set();
    const categories = new Set();
    
    products.forEach(p => {
      const name = p.nombre?.toLowerCase() || '';
      // Detectar colores
      const colorWords = ['blanco', 'negro', 'rojo', 'azul', 'verde', 'amarillo', 'naranja', 'rosado', 'morado', 'lila', 'fucsia', 'camuflada'];
      colorWords.forEach(color => {
        if (name.includes(color)) colors.add(color);
      });
      // Detectar categorías
      const categoryWords = ['camiseta', 'hoodie', 'chaqueta', 'guante', 'balaclava'];
      categoryWords.forEach(cat => {
        if (name.includes(cat)) categories.add(cat);
      });
    });
    
    return {
      colors: Array.from(colors).sort(),
      categories: Array.from(categories).sort()
    };
  }, [products]);

  // Productos filtrados
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    
    return products.filter(p => {
      const name = p.nombre?.toLowerCase() || '';
      // Búsqueda por texto
      if (searchTerm && !name.includes(searchTerm.toLowerCase())) return false;
      // Filtro por color
      if (filters.color && !name.includes(filters.color)) return false;
      // Filtro por categoría
      if (filters.category && !name.includes(filters.category)) return false;
      return true;
    });
  }, [products, searchTerm, filters]);

  // Paginación
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  // Métricas
  const metrics = useMemo(() => {
    if (!products) return { total: 0, lowStock: 0, outOfStock: 0, totalUnits: 0 };
    
    let lowStock = 0, outOfStock = 0, totalUnits = 0;
    products.forEach(p => {
      SIZES.forEach(size => {
        const stock = Number(p.tallas?.[size]?.total) || 0; // ✅ FIX: Number() asegura que siempre sumamos números, nunca concatenamos strings
        totalUnits += stock;
        if (stock === 0) outOfStock++;
        else if (stock <= (p.lowStockThreshold || 3)) lowStock++;
      });
    });
    return { total: products.length, lowStock, outOfStock, totalUnits };
  }, [products]);

  const clearFilters = () => {
    setFilters({ color: null, category: null });
    setSearchTerm("");
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || filters.color || filters.category;

  async function confirmAdjust() {
    if (!delta) return;
    try {
      await adjustStock.mutateAsync({
        productId: adjusting.productId,
        size: adjusting.size,
        delta: Number(delta),
        reason: "Ajuste manual",
      });
      toast.success(`Stock de ${adjusting.name} (${adjusting.size}) actualizado.`);
    } catch (error) {
      toast.error(error.message || "Error al ajustar el stock");
    } finally {
      setAdjusting(null);
      setDelta(0);
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-1 md:p-0">
        <Breadcrumbs items={[{ label: "Inventario" }]} />
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-1 md:p-0">
      <Breadcrumbs items={[{ label: "Inventario" }]} />
      
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Inventario</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPICard label="Productos" value={metrics.total} icon={Package} color="text-blue-500" />
        <KPICard label="Bajo stock" value={metrics.lowStock} icon={AlertTriangle} color="text-amber-500" />
        <KPICard label="Agotados" value={metrics.outOfStock} icon={AlertCircle} color="text-destructive" />
        <KPICard label="Unidades" value={metrics.totalUnits} icon={Package} color="text-emerald-500" />
      </div>

      {/* Barra de herramientas */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 bg-card p-3 rounded-lg border border-border/60 shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar producto..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="pl-9 h-9 bg-background"
            />
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant={showFilters ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="h-9 px-3"
            >
              <Filter className="h-4 w-4 mr-1.5" />
              Filtros
              {hasActiveFilters && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {Object.values(filters).filter(Boolean).length + (searchTerm ? 1 : 0)}
                </Badge>
              )}
            </Button>
            
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 px-2">
                <X className="h-4 w-4" />
              </Button>
            )}

            <Badge variant="secondary" className="h-9 px-3 font-mono text-xs hidden sm:flex">
              {filteredProducts.length} / {metrics.total}
            </Badge>
            
            {!isMobile && (
              <div className="flex border border-border rounded-md p-0.5 bg-muted/10">
                <button onClick={() => setViewMode("matrix")} className={`h-8 px-2.5 rounded transition-all ${viewMode === "matrix" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}>
                  <Table className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setViewMode("grid")} className={`h-8 px-2.5 rounded transition-all ${viewMode === "grid" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}>
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            
            {isMobile && (
              <Badge variant="outline" className="h-9 px-3 text-xs">
                <LayoutGrid className="h-3.5 w-3.5 mr-1.5" />
                Grid
              </Badge>
            )}
          </div>
        </div>

        {/* Panel de filtros expandible */}
        {showFilters && (
          <div className="bg-card border border-border/60 rounded-lg p-4 shadow-sm">
            <div className="flex flex-wrap gap-4">
              {availableFilters.colors.length > 0 && (
                <div className="flex-1 min-w-[150px]">
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5">Color</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant={!filters.color ? "default" : "outline"}
                      onClick={() => setFilters(f => ({ ...f, color: null }))}
                      className="h-7 px-2.5 text-xs"
                    >
                      Todos
                    </Button>
                    {availableFilters.colors.map(color => (
                      <Button
                        key={color}
                        size="sm"
                        variant={filters.color === color ? "default" : "outline"}
                        onClick={() => setFilters(f => ({ ...f, color: f.color === color ? null : color }))}
                        className="h-7 px-2.5 text-xs capitalize"
                      >
                        {color}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              
              {availableFilters.categories.length > 0 && (
                <div className="flex-1 min-w-[150px]">
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5">Categoría</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant={!filters.category ? "default" : "outline"}
                      onClick={() => setFilters(f => ({ ...f, category: null }))}
                      className="h-7 px-2.5 text-xs"
                    >
                      Todas
                    </Button>
                    {availableFilters.categories.map(cat => (
                      <Button
                        key={cat}
                        size="sm"
                        variant={filters.category === cat ? "default" : "outline"}
                        onClick={() => setFilters(f => ({ ...f, category: f.category === cat ? null : cat }))}
                        className="h-7 px-2.5 text-xs capitalize"
                      >
                        {cat}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <Card className="border-dashed py-12 text-center">
          <CardContent className="flex flex-col items-center gap-3">
            <Package className="h-10 w-10 text-muted-foreground/40" />
            <p className="text-base font-medium">No se encontraron productos</p>
            <p className="text-sm text-muted-foreground">
              {hasActiveFilters ? "Prueba quitando algunos filtros" : "No hay productos en el inventario"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Vista Matriz */}
          {viewMode === "matrix" && !isMobile && (
            <div className="border border-border/60 rounded-lg overflow-hidden shadow-sm">
              <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-card border-b border-border/60 sticky top-0 z-10">
                    <tr>
                      <th className="py-3 px-4 text-left font-medium text-xs uppercase tracking-wider text-muted-foreground bg-card">Producto</th>
                      {SIZES.map(s => (
                        <th key={s} className="py-3 px-2 text-center font-medium text-xs uppercase tracking-wider text-muted-foreground min-w-[52px] bg-card">{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {paginatedProducts.map(product => {
                      const { IconComponent, color, badgeClass, swatch } = useProductIcon(product.nombre);
                      return (
                        <tr key={product.id} className="hover:bg-muted/5 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className={`rounded p-1.5 ${badgeClass}`}>
                                <IconComponent className={`h-4 w-4 ${color}`} />
                              </div>
                              <ColorSwatch swatch={swatch} />
                              <span className="font-medium text-sm truncate max-w-[180px]">{product.nombre}</span>
                            </div>
                          </td>
                          {SIZES.map(size => {
                            const rawStock = product.tallas?.[size]?.total;
                            if (rawStock === undefined || rawStock === null) {
                              return <td key={size} className="py-3 px-2 text-center text-muted-foreground/30 font-mono text-sm">—</td>;
                            }
                            const stock = Number(rawStock) || 0; // ✅ FIX: evita NaN si el valor viene como string no numérico (ej. "")
                            return (
                              <td key={size} className="py-2 px-1 text-center">
                                <button
                                  onClick={() => setAdjusting({ productId: product.id, size, name: product.nombre, currentStock: stock })}
                                  className="w-full min-h-[32px] rounded-md hover:bg-muted/30 transition-colors"
                                >
                                  <StockBadge stock={stock} threshold={product.lowStockThreshold} />
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Vista Grid */}
          {(viewMode === "grid" || isMobile) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[700px] overflow-y-auto p-1">
              {paginatedProducts.map(product => {
                const { IconComponent, label, color, badgeClass, swatch } = useProductIcon(product.nombre);
                return (
                  <Card key={product.id} className="border-border/60 hover:shadow-md transition-shadow">
                    <CardHeader className="p-4 border-b border-border/40">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 ${badgeClass}`}>
                          <IconComponent className={`h-5 w-5 ${color}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <CardTitle className="text-sm font-semibold truncate">{product.nombre}</CardTitle>
                            <ColorSwatch swatch={swatch} />
                          </div>
                          <p className="text-xs text-muted-foreground">{label}</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="grid grid-cols-3 gap-2">
                        {SIZES.map(size => {
                          const rawStock = product.tallas?.[size]?.total;
                          if (rawStock === undefined || rawStock === null) {
                            return (
                              <div key={size} className="bg-muted/10 border border-border/30 rounded-lg p-2.5 text-center opacity-40 min-h-[48px]">
                                <span className="text-[10px] font-medium text-muted-foreground/60 uppercase">{size}</span>
                                <div className="text-sm font-mono mt-0.5">—</div>
                              </div>
                            );
                          }
                          const stock = Number(rawStock) || 0; // ✅ FIX: evita NaN si el valor viene como string no numérico (ej. "")
                          return (
                            <button
                              key={size}
                              onClick={() => setAdjusting({ productId: product.id, size, name: product.nombre, currentStock: stock })}
                              className="border border-border/40 rounded-lg p-2.5 text-center hover:bg-muted/20 transition-colors min-h-[48px]"
                            >
                              <span className="text-[10px] font-medium text-muted-foreground/60 uppercase">{size}</span>
                              <div className="mt-0.5">
                                <StockBadge stock={stock} threshold={product.lowStockThreshold} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-2 border-t border-border/60">
              <span className="text-sm text-muted-foreground">
                {filteredProducts.length} productos
              </span>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Anterior
                </Button>
                <span className="flex items-center px-3 text-sm">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Dialog de ajuste */}
      <Dialog open={!!adjusting} onOpenChange={open => !open && setAdjusting(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <SlidersHorizontal className="h-5 w-5 text-muted-foreground" />
              Ajustar stock
            </DialogTitle>
            <DialogDescription className="pt-1">
              <span className="font-medium text-foreground block">{adjusting?.name}</span>
              <span className="text-sm">
                Talla <Badge variant="outline" className="font-mono text-xs px-2">{adjusting?.size}</Badge>
                {' '}· Stock: <span className="font-mono font-medium">{adjusting?.currentStock}</span>
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 5, -1, -5].map(val => (
                <Button 
                  key={val}
                  type="button" 
                  variant="outline" 
                  onClick={() => setDelta(d => Number(d) + val)}
                  className={`h-9 rounded-md font-medium ${val > 0 ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20' : 'text-destructive hover:bg-destructive/5'}`}
                >
                  {val > 0 ? '+' : ''}{val}
                </Button>
              ))}
            </div>

            <Input
              type="number"
              value={delta === 0 ? "" : delta}
              onChange={e => setDelta(e.target.value === "" ? 0 : Number(e.target.value))}
              placeholder="Valor exacto"
              className="h-10 text-center font-mono text-base"
            />

            {delta !== 0 && (
              <div className={`p-3 rounded-md border text-sm flex items-center gap-2 ${
                delta > 0 
                  ? "bg-emerald-50/50 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400" 
                  : "bg-amber-50/50 dark:bg-amber-950/10 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400"
              }`}>
                {delta > 0 ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                <span>Nuevo stock: <strong>{adjusting?.currentStock + Number(delta)}</strong></span>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setAdjusting(null); setDelta(0); }} size="sm">Cancelar</Button>
            <Button onClick={confirmAdjust} disabled={adjustStock.isPending || delta === 0} size="sm">
              {adjustStock.isPending ? "Guardando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}