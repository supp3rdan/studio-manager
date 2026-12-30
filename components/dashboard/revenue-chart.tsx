"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import type { FaturamentoMensal } from "@/types/database";
import { Esqueleto } from "@/components/ui/esqueleto";

const RAIO_BARRA: Record<string, [number, number, number, number]> = {
  argila: [18, 13, 10, 8],
  esmalte: [22, 22, 8, 8],
  serum: [2, 2, 0, 0],
};

interface RevenueChartProps {
  data: FaturamentoMensal[];
  isLoading?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-surface-2 border border-border rounded-lg p-3 shadow-xl">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className="text-sm font-semibold text-gold">
          {new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
          }).format(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

export function RevenueChart({ data, isLoading }: RevenueChartProps) {
  if (isLoading) {
    return (
      <div className="h-64 flex items-center justify-center">
        <Esqueleto className="w-full h-full rounded-lg" />
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis
          dataKey="mes"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) =>
            new Intl.NumberFormat("pt-BR", {
              style: "currency",
              currency: "BRL",
              notation: "compact",
            }).format(v)
          }
          width={60}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgb(var(--ouro) / 0.07)" }} />
        <Bar
          dataKey="valor"
          fill="rgb(var(--barra))"
          radius={RAIO_BARRA[document.documentElement.dataset.tema ?? ""] ?? [4, 4, 0, 0]}
          maxBarSize={48}
        >
          {data.map((d, i) => (
            <Cell
              key={d.mes + i}
              fill={i === data.length - 1 ? "rgb(var(--barra-destaque))" : "rgb(var(--barra))"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
