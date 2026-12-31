"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingUp, CalendarCheck, Clock, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "@/components/dashboard/metric-card";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { PaymentChart } from "@/components/dashboard/payment-chart";
import {
  getDashboardMetrics,
  getFaturamentoMensal,
  getPagamentoPorMetodo,
} from "@/lib/queries/agendamentos";
import { getPerfilAtual } from "@/lib/queries/perfis";
import { formatCurrency } from "@/lib/utils";
import type {
  DashboardMetrics,
  FaturamentoMensal,
  PagamentoPorMetodo,
} from "@/types/database";

export default function DashboardPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [faturamento, setFaturamento] = useState<FaturamentoMensal[]>([]);
  const [pagamentos, setPagamentos] = useState<PagamentoPorMetodo[]>([]);
  const [carregando, setCarregando] = useState({ metricas: true, faturamento: true, pagamentos: true });

  // Cada bloco aparece assim que chega, sem esperar os outros
  useEffect(() => {
    let atual = true;
    const mostrar = <T,>(
      bloco: keyof typeof carregando,
      consulta: Promise<T>,
      guardar: (valor: T) => void
    ) =>
      consulta
        .then((valor) => atual && guardar(valor))
        .catch(() => atual && toast.error("Erro ao carregar métricas", { id: "painel" }))
        .finally(() => atual && setCarregando((c) => ({ ...c, [bloco]: false })));

    getPerfilAtual()
      .then((perfil) => {
        if (!atual) return;
        if (perfil?.tipo_usuario === "cliente") {
          router.replace("/cliente/agendamentos");
          return;
        }
        mostrar("metricas", getDashboardMetrics(), setMetrics);
        mostrar("faturamento", getFaturamentoMensal(), setFaturamento);
        mostrar("pagamentos", getPagamentoPorMetodo(), setPagamentos);
      })
      .catch(() => {
        if (!atual) return;
        toast.error("Erro ao carregar métricas", { id: "painel" });
        setCarregando({ metricas: false, faturamento: false, pagamentos: false });
      });
    return () => {
      atual = false;
    };
  }, [router]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Visão financeira e operacional em tempo real
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Faturamento Realizado"
          value={metrics ? formatCurrency(metrics.faturamentoRealizado) : "—"}
          description='Agendamentos com status "Concluído"'
          icon={<DollarSign className="w-5 h-5" />}
          isLoading={carregando.metricas}
          highlight
          nivel={
            metrics && metrics.faturamentoRealizado > 0
              ? metrics.faturamentoRealizado /
                (metrics.faturamentoRealizado + metrics.faturamentoPrevisto)
              : 0
          }
        />
        <MetricCard
          title="Faturamento Previsto"
          value={metrics ? formatCurrency(metrics.faturamentoPrevisto) : "—"}
          description='Status "Agendado" e "Confirmado"'
          icon={<TrendingUp className="w-5 h-5" />}
          isLoading={carregando.metricas}
        />
        <MetricCard
          title="Atendimentos Concluídos"
          value={metrics ? String(metrics.atendimentosConcluidos) : "—"}
          description="Total de serviços realizados"
          icon={<CalendarCheck className="w-5 h-5" />}
          status="Concluído"
          isLoading={carregando.metricas}
        />
        <MetricCard
          title="Agendamentos Pendentes"
          value={metrics ? String(metrics.agendamentosPendentes) : "—"}
          description="Agendados + Confirmados"
          icon={<Clock className="w-5 h-5" />}
          status="Agendado"
          isLoading={carregando.metricas}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold text-foreground">
                Faturamento — Últimos 6 meses
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <RevenueChart data={faturamento} isLoading={carregando.faturamento} />
            </CardContent>
          </Card>
        </div>
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold text-foreground">
                Receita por Método de Pagamento
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <PaymentChart data={pagamentos} isLoading={carregando.pagamentos} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
