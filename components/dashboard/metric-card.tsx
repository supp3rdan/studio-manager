import { cn, getStatusColor } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Esqueleto } from "@/components/ui/esqueleto";

interface MetricCardProps {
  title: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  isLoading?: boolean;
  highlight?: boolean;
  /** 0 a 1: enche o frasco no tema Sérum. */
  nivel?: number;
  /** Pinta o ícone com a cor deste status. */
  status?: string;
}

export function MetricCard({
  title,
  value,
  description,
  icon,
  isLoading,
  highlight,
  nivel,
  status,
}: MetricCardProps) {
  return (
    <Card
      className={cn(
        "relative overflow-hidden transition-all duration-200 hover:border-gold/30",
        highlight && "border-gold/20 painel-destaque"
      )}
    >
      {highlight && (
        <div className="absolute inset-0 bg-gradient-to-br from-gold/5 to-transparent pointer-events-none novo:hidden" />
      )}
      {nivel !== undefined && !isLoading && (
        <span aria-hidden="true" className="hidden serum:block absolute right-6 bottom-5">
          <span
            className="frasco block w-14 h-[84px] text-[40px]"
            style={{ "--nivel": nivel } as React.CSSProperties}
          />
        </span>
      )}
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-3">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div
            className={cn(
              "p-2 rounded-lg",
              nivel !== undefined && "serum:hidden",
              highlight
                ? "bg-gold/10 text-gold"
                : status
                  ? getStatusColor(status)
                  : "bg-realce/5 text-muted-foreground"
            )}
          >
            {icon}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            <Esqueleto className="h-8 w-2/3" />
            <Esqueleto className="h-3 w-full" />
          </div>
        ) : (
          <>
            <p
              className={cn(
                "text-2xl font-bold fonte-titulo",
                highlight && "novo:text-4xl novo:mt-1",
                highlight ? "text-gold" : "text-foreground"
              )}
            >
              {value}
            </p>
            <p className={cn("text-xs text-muted-foreground mt-1", highlight && "novo:text-sm serum:pr-20")}>{description}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
