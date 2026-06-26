import {
  Shirt,
  Hand,
  Wind,
  Crown,
  Sparkles,
  Shield,
  Bike,
  Package,
} from "lucide-react";

/**
 * Mapeo de categorías a iconos de Lucide
 * SOLO iconos que existen en lucide-react
 */
const CATEGORY_ICON_MAP = {
  camiseta: { icon: Shirt, label: "Camiseta" },
  hoodie: { icon: Shirt, label: "Hoodie" },
  chaqueta: { icon: Shield, label: "Chaqueta" },
  guantes: { icon: Hand, label: "Guantes" },
  balaclava: { icon: Shield, label: "Balaclava" },
  rompevientos: { icon: Wind, label: "Rompevientos" },
  acolchada: { icon: Shield, label: "Acolchada" },
  cuero: { icon: Crown, label: "Cuero" },
  reflectivo: { icon: Sparkles, label: "Reflectivo" },
  proteccion: { icon: Shield, label: "Protección" },
  moto: { icon: Bike, label: "Moto" },
  helmet: { icon: Shield, label: "Protección" },
  croptop: { icon: Shirt, label: "Croptop" },
  default: { icon: Package, label: "Producto" },
};

/**
 * Palabras clave para detectar categorías
 */
const KEYWORD_MAP = [
  { keywords: ["camiseta", "camisa"], category: "camiseta" },
  { keywords: ["hoodie", "sudader"], category: "hoodie" },
  { keywords: ["chaqueta", "jacket"], category: "chaqueta" },
  { keywords: ["guante"], category: "guantes" },
  { keywords: ["balaclava", "pasamontañas"], category: "balaclava" },
  { keywords: ["rompevientos", "windbreaker"], category: "rompevientos" },
  { keywords: ["acolchada"], category: "acolchada" },
  { keywords: ["cuero", "cuerotex"], category: "cuero" },
  { keywords: ["reflectivo"], category: "reflectivo" },
  { keywords: ["proteccion", "protector"], category: "proteccion" },
  { keywords: ["croptop", "crop top"], category: "croptop" },
  { keywords: ["fox", "alpinestar", "alpinestars"], category: "moto" },
];

/**
 * Detecta la categoría de un producto basado en su nombre
 */
function detectCategory(productName) {
  const normalized = productName.toLowerCase().trim();

  for (const { keywords, category } of KEYWORD_MAP) {
    for (const keyword of keywords) {
      if (normalized.includes(keyword)) {
        return category;
      }
    }
  }

  return "default";
}

/**
 * Mapeo de color de producto -> swatch visual con borde SIEMPRE visible,
 * en modo claro y oscuro. Usa un color de fondo sólido (no texto, no opacidad
 * variable) más un borde de contraste fijo, para que un producto blanco o
 * negro nunca se mezcle con el fondo de la página.
 * `dot` es el color exacto para un indicador tipo swatch (punto/cuadro).
 */
const PRODUCT_COLOR_MAP = [
  { keywords: ["blanco", "blanca"], dot: "bg-white", badge: "bg-white border-2 border-border text-foreground" },
  { keywords: ["negro", "negra"], dot: "bg-black", badge: "bg-black border-2 border-border text-white" },
  { keywords: ["rojo", "roja"], dot: "bg-red-600", badge: "bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/40" },
  { keywords: ["azul"], dot: "bg-blue-600", badge: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/40" },
  { keywords: ["verde"], dot: "bg-green-600", badge: "bg-green-500/15 text-green-700 dark:text-green-400 border border-green-500/40" },
  { keywords: ["amarillo"], dot: "bg-yellow-500", badge: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border border-yellow-500/40" },
  { keywords: ["naranja"], dot: "bg-orange-500", badge: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/40" },
  { keywords: ["rosado", "rosa"], dot: "bg-pink-500", badge: "bg-pink-500/15 text-pink-700 dark:text-pink-400 border border-pink-500/40" },
  { keywords: ["morado", "lila"], dot: "bg-purple-500", badge: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/40" },
  { keywords: ["fucsia"], dot: "bg-fuchsia-500", badge: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-400 border border-fuchsia-500/40" },
  { keywords: ["camuflada", "camuflaje"], dot: "bg-green-700", badge: "bg-green-700/15 text-green-800 dark:text-green-400 border border-green-700/40" },
  { keywords: ["reflectivo"], dot: "bg-yellow-300", badge: "bg-yellow-400/15 text-yellow-700 dark:text-yellow-400 border border-yellow-400/40" },
];

function detectProductColor(productName) {
  const normalized = productName.toLowerCase();
  for (const entry of PRODUCT_COLOR_MAP) {
    if (entry.keywords.some(keyword => normalized.includes(keyword))) {
      return entry;
    }
  }
  return null;
}

/**
 * Obtiene el icono y metadatos para un producto
 */
export function getProductIcon(productName) {
  const category = detectCategory(productName);
  const iconInfo = CATEGORY_ICON_MAP[category] || CATEGORY_ICON_MAP.default;

  return {
    icon: iconInfo.icon,
    label: iconInfo.label,
    category: category,
  };
}

/**
 * Color del ÍCONO de categoría (camiseta, hoodie, guante...).
 * ✅ FIX: siempre usa un color neutro del sistema de diseño (nunca el color
 * literal del producto), porque el ícono representa la categoría, no el
 * color de la prenda. Un ícono "blanco" sobre un fondo claro se volvía
 * invisible en modo claro — ese bug desaparece al no usar colores literales aquí.
 */
export function getProductColor() {
  return "text-foreground";
}

/**
 * Badge/contenedor que envuelve el ícono de categoría.
 * ✅ FIX: usa el color de acento del sistema (muted), no el color del producto,
 * por la misma razón de arriba — el ícono comunica categoría, no color.
 */
export function getProductBadge() {
  return "bg-muted/40 border border-border";
}

/**
 * Swatch del color real del producto (ej. un punto o chip junto al nombre).
 * Pensado para usarse aparte del ícono de categoría, con borde garantizado
 * en ambos temas para que blanco/negro nunca se confundan con el fondo.
 * Devuelve null si no se detecta ningún color en el nombre.
 */
export function getProductSwatch(productName) {
  const match = detectProductColor(productName);
  if (!match) return null;
  return { dot: match.dot, badge: match.badge };
}

/**
 * Hook personalizado para usar el servicio de iconos de productos
 */
export function useProductIcon(productName) {
  const { icon: IconComponent, label, category } = getProductIcon(productName);
  const color = getProductColor();
  const badgeClass = getProductBadge();
  const swatch = getProductSwatch(productName);

  return {
    IconComponent,
    label,
    category,
    color,
    badgeClass,
    swatch,
  };
}

export default {
  getProductIcon,
  getProductColor,
  getProductBadge,
  getProductSwatch,
  useProductIcon,
};