import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useProducts, SIZES } from "@/hooks/useProducts";
import { useCreateSale, useSales, useVoidSale } from "@/hooks/useSales";
import { formatCurrency, formatDate } from "@/lib/utils";

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function Ventas() {
  const { data: products, isLoading: loadingProducts } = useProducts();
  const month = currentMonthKey();
  const { data: sales, isLoading: loadingSales } = useSales(month);
  const createSale = useCreateSale();
  const voidSale = useVoidSale();

  const [productId, setProductId] = useState("");
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [saleToVoid, setSaleToVoid] = useState(null);

  const selectedProduct = useMemo(
    () => products?.find((p) => p.id === productId),
    [products, productId]
  );
  const total = (selectedProduct?.price ?? 0) * (Number(quantity) || 0);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedProduct || !size || !quantity) {
      toast.error("Completa producto, talla y cantidad.");
      return;
    }
    try {
      await createSale.mutateAsync({
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        size,
        quantity: Number(quantity),
        unitPrice: selectedProduct.price,
        total,
        date: new Date().toISOString(),
      });
      toast.success("Venta registrada");
      setProductId("");
      setSize("");
      setQuantity(1);
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function confirmVoid() {
    try {
      await voidSale.mutateAsync(saleToVoid.id);
      toast.success("Venta anulada");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaleToVoid(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: "Ventas" }]} />
      <h1 className="text-2xl font-semibold">Ventas</h1>

      <Card>
        <CardHeader>
          <CardTitle>Registrar venta</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingProducts ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="product">Producto</Label>
                <Select id="product" value={productId} onChange={(e) => setProductId(e.target.value)}>
                  <option value="">Selecciona...</option>
                  {products?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="size">Talla</Label>
                <Select id="size" value={size} onChange={(e) => setSize(e.target.value)}>
                  <option value="">Selecciona...</option>
                  {SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="quantity">Cantidad</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Total</Label>
                <p className="flex h-10 items-center text-lg font-semibold text-primary">
                  {formatCurrency(total)}
                </p>
              </div>
              <Button type="submit" size="lg" className="sm:col-span-4" disabled={createSale.isPending}>
                {createSale.isPending ? "Registrando..." : "Registrar venta"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial del mes</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loadingSales ? (
            <Skeleton className="h-48 w-full" />
          ) : !sales?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Aún no hay ventas registradas este mes.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2">Fecha</th>
                  <th className="py-2">Producto</th>
                  <th className="py-2">Talla</th>
                  <th className="py-2">Cant.</th>
                  <th className="py-2">Total</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id} className="border-t border-border">
                    <td className="py-2">{formatDate(sale.date)}</td>
                    <td className="py-2">{sale.productName}</td>
                    <td className="py-2">{sale.size}</td>
                    <td className="py-2">{sale.quantity}</td>
                    <td className="py-2">{formatCurrency(sale.total)}</td>
                    <td className="py-2 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSaleToVoid(sale)}>
                        Anular
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!saleToVoid} onOpenChange={(open) => !open && setSaleToVoid(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Anular venta</DialogTitle>
            <DialogDescription>
              Esta acción devuelve el inventario y elimina el registro de {saleToVoid?.productName} (
              {saleToVoid?.size}). No se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaleToVoid(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmVoid} disabled={voidSale.isPending}>
              {voidSale.isPending ? "Anulando..." : "Sí, anular"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
