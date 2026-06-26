import { Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import Dashboard from "@/pages/Dashboard";
import Ventas from "@/pages/Ventas";
import Inventario from "@/pages/Inventario";
import Finanzas from "@/pages/Finanzas";
import Configuracion from "@/pages/Configuracion";

export default function App() {
  return (
    <ThemeProvider>
      <Toaster richColors position="top-right" />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="ventas" element={<Ventas />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="finanzas" element={<Finanzas />} />
          <Route path="configuracion" element={<Configuracion />} />
        </Route>
      </Routes>
    </ThemeProvider>
  );
}
