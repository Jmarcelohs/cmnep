import type { SituacaoPagamentoLocacao } from "@/lib/supabase/database.types";

export const SITUACOES_PAGAMENTO: SituacaoPagamentoLocacao[] = ["em_aberto", "pago", "cancelada"];

export const ROTULO_SITUACAO_PAGAMENTO: Record<SituacaoPagamentoLocacao, string> = {
  em_aberto: "Em aberto",
  pago: "Pago",
  cancelada: "Cancelada",
};

// Classes de cor (Tailwind) da etiqueta e do seletor de cada situação.
export const COR_SITUACAO_PAGAMENTO: Record<SituacaoPagamentoLocacao, string> = {
  em_aberto: "border-amber-300 bg-amber-50 text-amber-800",
  pago: "border-emerald-300 bg-emerald-50 text-emerald-800",
  cancelada: "border-slate-300 bg-slate-100 text-slate-600",
};

// Valor vindo de fora (formulário, URL) — qualquer coisa fora das três
// situações vira undefined, nunca chega ao banco.
export function lerSituacaoPagamento(valor: unknown): SituacaoPagamentoLocacao | undefined {
  return SITUACOES_PAGAMENTO.find((s) => s === valor);
}
