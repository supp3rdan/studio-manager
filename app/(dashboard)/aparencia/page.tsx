import { SeletorTema } from "@/components/tema/seletor-tema";

export const metadata = { title: "Aparência · Studio Manager" };

export default function AparenciaPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Aparência</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Toque em um visual para usar. Só você vê essa mudança, e pode trocar quando quiser.
        </p>
      </div>
      <SeletorTema />
    </div>
  );
}
