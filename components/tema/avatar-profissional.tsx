import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Clássico: ícone. Demais temas: inicial do nome, na forma do tema. */
export function AvatarProfissional({ nome, grande }: { nome: string; grande?: boolean }) {
  return (
    <span
      className={cn(
        "shrink-0 flex items-center justify-center border",
        grande
          ? "w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gold/15 border-gold/30"
          : "w-10 h-10 rounded-xl bg-gold/10 border-gold/20 novo:w-12 novo:h-12",
        "novo:border-transparent argila:bg-[#C3CFB7] argila:text-[#1F2A1D] esmalte:bg-[#FBDCE5] esmalte:text-[#A30D33] serum:bg-[#CFDCF2] serum:text-[#14264D]",
        grande && "argila:bg-[#34432F] argila:text-[#F4F7F0] esmalte:bg-[#FF6F4E] esmalte:text-[#4A0A24] serum:bg-white"
      )}
    >
      <Sparkles
        className={cn("text-gold novo:hidden", grande ? "w-8 h-8 sm:w-10 sm:h-10" : "w-5 h-5")}
      />
      <span className={cn("hidden novo:inline fonte-titulo font-bold", grande ? "text-3xl" : "text-xl")}>
        {(nome.trim()[0] ?? "?").toLocaleUpperCase("pt-BR")}
      </span>
    </span>
  );
}
