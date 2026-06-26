import { useProductIcon } from "@/services/productIconService";

/**
 * Componente para renderizar el icono de un producto
 */
export function ProductIcon({ name, className = "", size = 5, showBadge = false }) {
  const { IconComponent, label, color, badgeClass } = useProductIcon(name);
  
  if (showBadge) {
    return (
      <div className={`inline-flex items-center gap-2 rounded-full border px-2 py-0.5 ${badgeClass}`}>
        <IconComponent className={`h-${size} w-${size} ${color} ${className}`} />
        <span className="text-xs">{label}</span>
      </div>
    );
  }
  
  return (
    <IconComponent 
      className={`h-${size} w-${size} ${color} ${className}`} 
      aria-label={label}
    />
  );
}

export default ProductIcon;