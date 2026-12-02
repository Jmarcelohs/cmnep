import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUsuario } from "@/lib/auth/get-current-usuario";
import { formatarData, formatarMoeda } from "@/lib/pdf/formato";
import { DownloadPdfButton } from "@/components/download-pdf-button";
import { ExcluirSolicitacaoButton } from "@/components/excluir-solicitacao-button";
import { MenuAcoes } from "@/components/menu-acoes";
import { Paginacao } from "@/components/paginacao";
import { calcularPagina, totalDePaginas } from "@/lib/paginacao";
import {
  ROTULO_SITUACAO_PAGAMENTO,
  SITUACOES_PAGAMENTO,
  lerSituacaoPagamento,
} from "@/lib/veiculos-locacao/situacao-pagamento";
import { excluirLocacao } from "./actions";
import { SituacaoPagamentoSelect } from "./situacao-pagamento-select";

export default async function VeiculosPage({
  searchParams,
}: {
  searchParams: Promise<{
    ano?: string;
    solicitante?: string;
    situacao?: string;
    pagina?: string;
    error?: string;
  }>;
}) {
  const { ano, solicitante, situacao: situacaoStr, pagina: paginaStr, error: errorMsg } = await searchParams;
  const situacao = lerSituacaoPagamento(situacaoStr);
  const usuario = await getCurrentUsuario();
  const podeGerenciar =
    usuario?.papel === "admin" ||
    usuario?.papel === "ordenador_despesa" ||
    usuario?.papel === "gestor_diarias";

  const supabase = await createClient();
  const { pagina, de, ate } = calcularPagina(paginaStr);

  let query = supabase
    .from("veiculos_locacao_solicitacoes")
    .select(
      "id, numero, ano, data_pedido, solicitante_nome, condutor_nome, veiculo_descricao, valor_total, locadora, situacao_pagamento",
      { count: "exact" },
    )
    .order("ano", { ascending: false })
    .order("numero", { ascending: false })
    .range(de, ate);

  if (ano) query = query.eq("ano", Number(ano));
  if (solicitante) query = query.ilike("solicitante_nome", `%${solicitante}%`);
  if (situacao) query = query.eq("situacao_pagamento", situacao);

  const { data: locacoes, error, count } = await query;

  const { data: todosAnos } = await supabase
    .from("veiculos_locacao_solicitacoes")
    .select("ano")
    .order("ano", { ascending: false });
  const anosDisponiveis = Array.from(new Set((todosAnos ?? []).map((a) => a.ano)));

  const paramsBase = new URLSearchParams({
    ...(ano ? { ano } : {}),
    ...(solicitante ? { solicitante } : {}),
    ...(situacao ? { situacao } : {}),
  });

  // Soma de todo o filtro (não só da página atual) — consulta separada, só
  // as colunas de valor e de situação. Cancelada não conta no total (a
  // autorização não será paga), mas aparece no resumo por situação.
  let queryTotal = supabase
    .from("veiculos_locacao_solicitacoes")
    .select("valor_total, situacao_pagamento");
  if (ano) queryTotal = queryTotal.eq("ano", Number(ano));
  if (solicitante) queryTotal = queryTotal.ilike("solicitante_nome", `%${solicitante}%`);
  if (situacao) queryTotal = queryTotal.eq("situacao_pagamento", situacao);
  const { data: todosDoFiltro } = await queryTotal;
  const porSituacao = { em_aberto: 0, pago: 0, cancelada: 0 };
  for (const l of todosDoFiltro ?? []) {
    porSituacao[l.situacao_pagamento] += Number(l.valor_total);
  }
  const total = porSituacao.em_aberto + porSituacao.pago;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-brand-navy">Locação de Veículos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Pregão nº 003/2026 (Processo PRC011) — Locadora LOCAMAR LTDA.
          </p>
        </div>
        {podeGerenciar && (
          <Link
            href="/veiculos/novo"
            className="rounded-md bg-brand-navy px-3 py-2 text-sm font-medium text-white hover:bg-brand-navy-light"
          >
            Nova solicitação
          </Link>
        )}
      </div>

      <form className="mt-4 flex flex-wrap items-end gap-3 text-sm" action="/veiculos">
        <div>
          <label htmlFor="filtro-ano" className="block text-xs font-medium text-slate-500">Ano</label>
          <select
            id="filtro-ano"
            name="ano"
            defaultValue={ano ?? ""}
            className="mt-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          >
            <option value="">Todos</option>
            {anosDisponiveis.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filtro-solicitante" className="block text-xs font-medium text-slate-500">Solicitante</label>
          <input
            id="filtro-solicitante"
            name="solicitante"
            defaultValue={solicitante ?? ""}
            placeholder="Buscar por nome"
            className="mt-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="filtro-situacao" className="block text-xs font-medium text-slate-500">Pagamento</label>
          <select
            id="filtro-situacao"
            name="situacao"
            defaultValue={situacao ?? ""}
            className="mt-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          >
            <option value="">Todos</option>
            {SITUACOES_PAGAMENTO.map((s) => (
              <option key={s} value={s}>
                {ROTULO_SITUACAO_PAGAMENTO[s]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Filtrar
        </button>
        <a
          href={`/api/veiculos/csv?${new URLSearchParams({
            ...(ano ? { ano } : {}),
            ...(solicitante ? { solicitante } : {}),
            ...(situacao ? { situacao } : {}),
          }).toString()}`}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Exportar CSV
        </a>
        <div className="ml-auto text-right text-sm">
          <p className="font-medium text-slate-700">
            Total do filtro (sem canceladas): {formatarMoeda(total)}
          </p>
          <p className="text-xs text-slate-500">
            Em aberto {formatarMoeda(porSituacao.em_aberto)} · Pago {formatarMoeda(porSituacao.pago)} ·
            Cancelada {formatarMoeda(porSituacao.cancelada)}
          </p>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          Erro ao carregar solicitações: {error.message}
        </p>
      )}
      {errorMsg && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{errorMsg}</p>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-brand-navy/5">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Nº</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Data</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Solicitante</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Condutor</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Veículo</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Valor</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Pagamento</th>
              <th className="px-4 py-2 text-left font-medium text-slate-600">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {locacoes?.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 text-slate-900">
                  {l.numero}/{l.ano}
                </td>
                <td className="px-4 py-2 text-slate-700">{formatarData(l.data_pedido)}</td>
                <td className="px-4 py-2 text-slate-700">{l.solicitante_nome}</td>
                <td className="px-4 py-2 text-slate-700">{l.condutor_nome}</td>
                <td className="px-4 py-2 text-slate-700">{l.veiculo_descricao}</td>
                <td className="px-4 py-2 text-slate-700">{formatarMoeda(l.valor_total)}</td>
                <td className="px-4 py-2">
                  <SituacaoPagamentoSelect
                    id={l.id}
                    valor={l.situacao_pagamento}
                    podeEditar={podeGerenciar}
                  />
                </td>
                <td className="px-4 py-2">
                  <MenuAcoes>
                    <DownloadPdfButton
                      variant="menu"
                      url={`/api/veiculos/${l.id}/pdf`}
                      nomeArquivoPadrao={`locacao-veiculo-${l.numero}-${l.ano}.pdf`}
                    />
                    <DownloadPdfButton
                      variant="menu"
                      url={`/api/veiculos/${l.id}/imagem`}
                      nomeArquivoPadrao={`locacao-veiculo-${l.numero}-${l.ano}.png`}
                      label="Baixar imagem"
                    />
                    {podeGerenciar && (
                      <>
                        <Link
                          href={`/veiculos/${l.id}/editar`}
                          className="block w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          Editar
                        </Link>
                        <ExcluirSolicitacaoButton
                          variant="menu"
                          action={excluirLocacao.bind(null, l.id)}
                          mensagemConfirmacao={`Tem certeza que deseja excluir a solicitação ${l.numero}/${l.ano}? Essa ação não pode ser desfeita.`}
                        />
                      </>
                    )}
                  </MenuAcoes>
                </td>
              </tr>
            ))}
            {locacoes?.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate-400">
                  Nenhuma solicitação encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Paginacao
        pagina={pagina}
        totalPaginas={totalDePaginas(count)}
        count={count}
        baseHref="/veiculos"
        paramsBase={paramsBase}
      />
    </div>
  );
}
