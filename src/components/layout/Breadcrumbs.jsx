import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items }) {
  return (
    <nav className="mb-4 flex items-center gap-1 text-sm text-muted-foreground" aria-label="breadcrumb">
      <Link to="/" className="hover:text-foreground">
        Dashboard
      </Link>
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1">
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">{item.label}</span>
        </span>
      ))}
    </nav>
  );
}
