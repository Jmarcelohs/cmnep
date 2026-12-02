"use client";

import { useState, useTransition } from "react";
import type { SituacaoPagamentoLocacao } from "@/lib/supabase/database.types";
import {
  COR_SITUACAO_PAGAMENTO,
  ROTULO_SITUACAO_PAGAMENTO,
  SITUACOES_PAGAMENTO,
} from "@/lib/veiculos-locacao/situacao-pagamento";
import { alterarSituacaoPagamento } from "./actions";

// Etiqueta colorida de leitura (quem não gerencia) ou seletor que grava na
// hora (quem gerencia) — o valor exibido volta ao anterior se o servidor
// recusar a troca.
export function SituacaoPagamentoSelect({
  id,
  valor,
  podeEditar,
}: {
  id: string;
  valor: SituacaoPagamentoLocacao;
  podeEditar: boolean;
}) {
  const [atual, setAtual] = useState(valor);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  if (!podeEditar) {
    return (
      <span
        className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${COR_SITUACAO_PAGAMENTO[valor]}`}
      >
        {ROTULO_SITUACAO_PAGAMENTO[valor]}
      </span>
    );
  }

  function trocar(nova: SituacaoPagamentoLocacao) {
    const anterior = atual;
    setAtual(nova);
    setErro(null);
    iniciar(async () => {
      const resultado = await alterarSituacaoPagamento(id, nova);
      if (resultado.erro) {
        setAtual(anterior);
        setErro(resultado.erro);
      }
    });
  }

  return (
    <div>
      <select
        aria-label="Situação do pagamento"
        value={atual}
        disabled={pendente}
        onChange={(e) => trocar(e.target.value as SituacaoPagamentoLocacao)}
        className={`rounded-md border px-2 py-1 text-xs font-medium disabled:opacity-60 ${COR_SITUACAO_PAGAMENTO[atual]}`}
      >
        {SITUACOES_PAGAMENTO.map((s) => (
          <option key={s} value={s}>
            {ROTULO_SITUACAO_PAGAMENTO[s]}
          </option>
        ))}
      </select>
      {erro && <p className="mt-1 text-xs text-red-700">{erro}</p>}
    </div>
  );
}
