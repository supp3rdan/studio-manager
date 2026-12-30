import { cn } from "@/lib/utils";

/** Liga o campo à mensagem dele para leitores de tela. */
export const ariaErro = (id: string, erro: unknown) =>
  erro ? ({ "aria-invalid": true, "aria-describedby": id } as const) : {};

/** Mensagem de erro logo abaixo do campo, anunciada assim que aparece. */
export function ErroCampo({ id, className, children }: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p id={id} role="alert" className={cn("text-xs text-destructive", className)}>
      {children}
    </p>
  );
}
