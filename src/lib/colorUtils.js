/**
 * Utilidades centralizadas para conversión de colores HEX ↔ HSL
 * 
 * Reglas:
 * - Backend ↔ Frontend: siempre HSL
 * - Variables CSS: siempre HSL
 * - Inputs color: siempre HEX
 */

/**
 * Convierte HEX a HSL
 * @param {string} hex - Color en formato HEX (#RGB o #RRGGBB)
 * @returns {string|null} Color en formato HSL "H S% L%" o null si es inválido
 */
export function hexToHsl(hex) {
  if (!isHexColor(hex)) {
    return null;
  }

  // Remover # si existe
  const cleanHex = hex.replace("#", "");
  
  // Parsear valores RGB
  let r, g, b;
  if (cleanHex.length === 3) {
    // Formato corto #RGB
    r = parseInt(cleanHex[0] + cleanHex[0], 16) / 255;
    g = parseInt(cleanHex[1] + cleanHex[1], 16) / 255;
    b = parseInt(cleanHex[2] + cleanHex[2], 16) / 255;
  } else if (cleanHex.length === 6) {
    // Formato largo #RRGGBB
    r = parseInt(cleanHex.substring(0, 2), 16) / 255;
    g = parseInt(cleanHex.substring(2, 4), 16) / 255;
    b = parseInt(cleanHex.substring(4, 6), 16) / 255;
  } else {
    return null;
  }

  // Convertir RGB a HSL
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  
  if (max === min) {
    // Escala de grises
    return `0 0% ${Math.round(l * 100)}%`;
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h;
  switch (max) {
    case r:
      h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      break;
    case g:
      h = ((b - r) / d + 2) / 6;
      break;
    case b:
      h = ((r - g) / d + 4) / 6;
      break;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Convierte HSL a HEX
 * @param {string} hsl - Color en formato HSL "H S% L%"
 * @returns {string|null} Color en formato HEX (#RRGGBB) o null si es inválido
 */
export function hslToHex(hsl) {
  if (!isHslColor(hsl)) {
    return null;
  }

  // Parsear valores HSL
  const parts = hsl.trim().split(/\s+/);
  const h = parseInt(parts[0]) / 360;
  const s = parseInt(parts[1]) / 100;
  const l = parseInt(parts[2]) / 100;

  // Convertir HSL a RGB
  let r, g, b;

  if (s === 0) {
    // Escala de grises
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  // Convertir a HEX
  const toHex = (value) => {
    const hex = Math.round(value * 255).toString(16);
    return hex.length === 1 ? `0${hex}` : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Valida si un string es un color HEX válido
 * @param {string} color - String a validar
 * @returns {boolean} true si es HEX válido
 */
export function isHexColor(color) {
  if (!color || typeof color !== "string") {
    return false;
  }
  return /^#?([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color.trim());
}

/**
 * Valida si un string es un color HSL válido
 * @param {string} color - String a validar
 * @returns {boolean} true si es HSL válido
 */
export function isHslColor(color) {
  if (!color || typeof color !== "string") {
    return false;
  }
  // Formato esperado: "H S% L%" donde H=0-360, S=0-100%, L=0-100%
  return /^\s*\d+\s+\d+%\s+\d+%\s*$/.test(color.trim());
}

/**
 * Normaliza un color HEX (agrega # si falta)
 * @param {string} hex - Color HEX
 * @returns {string} HEX normalizado con #
 */
export function normalizeHex(hex) {
  if (!hex) return hex;
  return hex.startsWith("#") ? hex : `#${hex}`;
}

/**
 * Normaliza un color HSL (formato consistente)
 * @param {string} hsl - Color HSL
 * @returns {string} HSL normalizado
 */
export function normalizeHsl(hsl) {
  if (!hsl) return hsl;
  return hsl.trim().replace(/\s+/g, " ");
}