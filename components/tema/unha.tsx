import { cn } from "@/lib/utils";

const FIXAS: Record<string, string> = {
  "Cílios": "#7B4BB3",
  "Sobrancelhas": "#E884A6",
  "Depilação": "#FF6F4E",
};
const ESMALTES = ["#C4123F", "#FF6F4E", "#7B4BB3", "#E884A6", "#4A0A24", "#D98A1F", "#2F7F86"];

/** Cada categoria tem sempre o mesmo esmalte. */
export function corDoEsmalte(categoria: string): string {
  if (FIXAS[categoria]) return FIXAS[categoria];
  let hash = 0;
  for (const letra of categoria) hash = (hash * 31 + letra.charCodeAt(0)) >>> 0;
  return ESMALTES[hash % ESMALTES.length];
}

/** Só aparece no tema Esmalte. */
export function Unha({ categoria, className }: { categoria: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("unha hidden esmalte:block w-7 h-10", className)}
      style={{ backgroundColor: corDoEsmalte(categoria) }}
    />
  );
}
