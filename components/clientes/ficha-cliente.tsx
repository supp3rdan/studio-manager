"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ClipboardList, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { excluirFicha, getFicha, salvarFicha } from "@/lib/queries/fichas";
import { cn } from "@/lib/utils";
import type { FichaCliente as Ficha, PressaoMassagem } from "@/types/database";
import { Esqueleto } from "@/components/ui/esqueleto";

const AREAS = [
  "Cabeça", "Pescoço", "Ombros", "Braços", "Mãos", "Costas superior", "Lombar",
  "Quadril", "Coxas", "Joelhos", "Panturrilhas", "Pés",
];
const PONTOS_ATENCAO = [
  "Gestante", "Pressão alta", "Problema cardíaco", "Marca-passo", "Trombose", "Varizes",
  "Diabetes", "Câncer ou tratamento", "Cirurgia recente", "Lesão ou fratura", "Hérnia de disco",
  "Osteoporose", "Febre ou infecção", "Problema de pele",
];
const PRESSOES: PressaoMassagem[] = ["Leve", "Média", "Forte"];

interface Dados {
  queixa: string;
  areas: string[];
  pressao: PressaoMassagem | null;
  pontos_atencao: string[];
  alergias: string;
  medicamentos: string;
  observacoes: string;
}

const paraDados = (f: Ficha | null): Dados => ({
  queixa: f?.queixa ?? "",
  areas: f?.areas ?? [],
  pressao: f?.pressao ?? null,
  pontos_atencao: f?.pontos_atencao ?? [],
  alergias: f?.alergias ?? "",
  medicamentos: f?.medicamentos ?? "",
  observacoes: f?.observacoes ?? "",
});

const alternar = (lista: string[], item: string) =>
  lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item];

function Opcoes({ rotulo, opcoes, marcadas, onAlternar, alerta }: {
  rotulo: string;
  opcoes: string[];
  marcadas: string[];
  onAlternar: (opcao: string) => void;
  alerta?: boolean;
}) {
  return (
    <div role="group" aria-label={rotulo} className="space-y-2">
      <p className="text-sm font-medium">{rotulo}</p>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const ativa = marcadas.includes(o);
          return (
            <button
              key={o} type="button" aria-pressed={ativa} onClick={() => onAlternar(o)}
              className={cn(
                "px-3 py-1.5 rounded-full border text-xs transition-colors",
                !ativa && "border-border text-muted-foreground hover:text-foreground",
                ativa && !alerta && "bg-gold border-gold text-gold-contraste font-medium",
                ativa && alerta && "bg-amber-400/15 border-amber-400/50 text-amber-300 font-medium"
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FichaCliente({ clienteId, tipo }: { clienteId: string; tipo: "massagem" | "basica" }) {
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [dados, setDados] = useState<Dados>(paraDados(null));
  const [estado, setEstado] = useState<"carregando" | "erro" | "pronta">("carregando");
  const [tentativa, setTentativa] = useState(0);
  const [editando, setEditando] = useState(false);
  const [consentiu, setConsentiu] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    let atual = true;
    setEstado("carregando");
    getFicha(clienteId)
      .then((f) => {
        if (!atual) return;
        setFicha(f);
        setEstado("pronta");
      })
      .catch(() => atual && setEstado("erro"));
    return () => {
      atual = false;
    };
  }, [clienteId, tentativa]);

  const editar = () => {
    setDados(paraDados(ficha));
    setConsentiu(!!ficha);
    setEditando(true);
  };
  const mudar = (patch: Partial<Dados>) => setDados((d) => ({ ...d, ...patch }));

  const salvar = async () => {
    setSalvando(true);
    try {
      const salva = await salvarFicha({
        cliente_id: clienteId,
        queixa: dados.queixa.trim() || null,
        areas: dados.areas,
        pressao: dados.pressao,
        pontos_atencao: dados.pontos_atencao,
        alergias: dados.alergias.trim() || null,
        medicamentos: dados.medicamentos.trim() || null,
        observacoes: dados.observacoes.trim() || null,
        consentimento_em: ficha?.consentimento_em ?? new Date().toISOString(),
      });
      setFicha(salva);
      setEditando(false);
      toast.success("Ficha salva ✓");
    } catch (err) {
      toast.error("Erro ao salvar ficha", { description: (err as Error)?.message });
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    setExcluindo(true);
    try {
      await excluirFicha(clienteId);
      setFicha(null);
      setEditando(false);
      toast.success("Ficha excluída");
    } catch {
      toast.error("Erro ao excluir ficha");
    } finally {
      setExcluindo(false);
    }
  };

  const linhas: [string, string | null | undefined][] = [
    ["Queixa principal", ficha?.queixa],
    ["Regiões", ficha?.areas.join(", ")],
    ["Pressão preferida", ficha?.pressao],
    ["Alergias", ficha?.alergias],
    ["Medicamentos", ficha?.medicamentos],
    ["Anotações", ficha?.observacoes],
  ];

  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 space-y-4" aria-label="Ficha do cliente">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-gold" />
            Ficha do cliente
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Só você vê estas informações.
          </p>
        </div>
        {estado === "pronta" && !editando && (
          <Button size="sm" variant={ficha ? "outline" : "default"} onClick={editar}>
            {ficha ? "Editar ficha" : "Preencher ficha"}
          </Button>
        )}
      </div>

      {estado === "carregando" && <Esqueleto className="h-16 rounded-lg" />}
      {estado === "erro" && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span>Não foi possível carregar a ficha.</span>
          <Button size="sm" variant="outline" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</Button>
        </div>
      )}

      {estado === "pronta" && !editando && !ficha && (
        <p className="text-sm text-muted-foreground">
          Registre queixas, alergias e pontos de atenção antes do primeiro atendimento.
        </p>
      )}

      {estado === "pronta" && !editando && ficha && (
        <>
          {ficha.pontos_atencao.length > 0 && (
            <p className="flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span><strong>Pontos de atenção:</strong> {ficha.pontos_atencao.join(", ")}</span>
            </p>
          )}
          <dl className="space-y-2 text-sm">
            {linhas.filter(([, v]) => v).map(([rotulo, valor]) => (
              <div key={rotulo}>
                <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                <dd className="whitespace-pre-wrap break-words">{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">
            Autorizada em {new Date(ficha.consentimento_em).toLocaleDateString("pt-BR", { timeZone: "America/Manaus" })}
            {" · "}atualizada em {new Date(ficha.atualizado_em).toLocaleDateString("pt-BR", { timeZone: "America/Manaus" })}
          </p>
        </>
      )}

      {editando && (
        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="ficha-queixa">Queixa principal ou objetivo</Label>
            <Textarea id="ficha-queixa" rows={2} maxLength={1000} value={dados.queixa} onChange={(e) => mudar({ queixa: e.target.value })} />
          </div>
          {tipo === "massagem" && (
            <>
              <Opcoes
                rotulo="Regiões com dor ou tensão" opcoes={AREAS} marcadas={dados.areas}
                onAlternar={(o) => mudar({ areas: alternar(dados.areas, o) })}
              />
              <Opcoes
                rotulo="Pressão preferida" opcoes={PRESSOES} marcadas={dados.pressao ? [dados.pressao] : []}
                onAlternar={(o) => mudar({ pressao: dados.pressao === o ? null : (o as PressaoMassagem) })}
              />
            </>
          )}
          <Opcoes
            alerta rotulo="Pontos de atenção" opcoes={PONTOS_ATENCAO} marcadas={dados.pontos_atencao}
            onAlternar={(o) => mudar({ pontos_atencao: alternar(dados.pontos_atencao, o) })}
          />
          <p className="text-xs text-muted-foreground">
            Na dúvida sobre atender, peça a liberação de um médico.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="ficha-alergias">Alergias (óleos, cremes, látex...)</Label>
            <Textarea id="ficha-alergias" rows={2} maxLength={1000} value={dados.alergias} onChange={(e) => mudar({ alergias: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ficha-medicamentos">Medicamentos em uso</Label>
            <Textarea id="ficha-medicamentos" rows={2} maxLength={1000} value={dados.medicamentos} onChange={(e) => mudar({ medicamentos: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ficha-observacoes">Anotações das sessões</Label>
            <Textarea id="ficha-observacoes" rows={4} maxLength={4000} value={dados.observacoes} onChange={(e) => mudar({ observacoes: e.target.value })} />
          </div>
          {!ficha && (
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <input
                type="checkbox" checked={consentiu} onChange={(e) => setConsentiu(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-gold"
              />
              <span>O cliente autorizou o registro destes dados de saúde para o atendimento.</span>
            </label>
          )}
          <div className="flex flex-wrap gap-2 justify-end">
            {ficha && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="mr-auto text-destructive" disabled={salvando || excluindo}>
                    {excluindo ? "Excluindo..." : "Excluir ficha"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir a ficha?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Os dados de saúde serão apagados e não podem ser recuperados. O cadastro e os agendamentos continuam.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={excluir}>Excluir</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <Button variant="outline" onClick={() => setEditando(false)} disabled={salvando}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando || excluindo || !consentiu}>
              {salvando && <Loader2 className="w-4 h-4 animate-spin" />}
              Salvar ficha
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
