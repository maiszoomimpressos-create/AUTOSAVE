import { getAccountBalance } from "@/lib/apibrasil";
import { getBalanceAlertSettings } from "@/lib/balance-alert";
import { listRecentSearchLogs } from "@/lib/search-logs";
import { listRecentSyncLogs } from "@/lib/sync-logs";
import BalanceAlertCard from "@/components/BalanceAlertCard";
import SearchLogTable from "@/components/SearchLogTable";
import SyncLogTable from "@/components/SyncLogTable";

function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Mensagens amigáveis pro motivo da falha — os códigos vêm de
// src/lib/apibrasil.ts (getAccountBalance).
const FAILURE_LABELS: Record<string, string> = {
  not_configured: "o token da APIBrasil não está configurado",
  timeout: "a APIBrasil demorou demais pra responder",
  network_error: "não deu pra conectar na APIBrasil",
  unexpected_response: "a APIBrasil devolveu uma resposta em formato inesperado",
};

function failureLabel(reason: string): string {
  return FAILURE_LABELS[reason] ?? `a APIBrasil devolveu um erro (${reason})`;
}

export default async function SaldoPage() {
  const workspaceId = process.env.DEFAULT_WORKSPACE_ID!;
  const [result, alertSettings, searchLogs, syncLogs] = await Promise.all([
    getAccountBalance(),
    getBalanceAlertSettings(workspaceId),
    listRecentSearchLogs(workspaceId),
    listRecentSyncLogs(workspaceId),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-ink">Saldo</h1>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-elevated p-6">
          {result.ok ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  APIBrasil
                </span>
                <span className="text-xs font-medium text-ink-muted">Saldo disponível</span>
                <span className="text-4xl font-semibold text-ink">{formatBRL(result.balance)}</span>
              </div>

              <BalanceAlertCard settings={alertSettings} />
            </div>
          ) : (
            <p className="text-sm text-amber-600">
              Não foi possível consultar o saldo agora: {failureLabel(result.reason)}. Recarregue a
              página pra tentar de novo.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Histórico de buscas</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Data/hora e por qual meio (Tipo7, Mai Drive ou outra integração
            conectada via chave de API) cada busca de placa ou cliente foi
            feita — de onde o resultado saiu (base local ou API Brasil) e
            quanto essa consulta custou. Mostrando as últimas {searchLogs.length}.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-elevated">
          <SearchLogTable logs={searchLogs} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Histórico de sincronização</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Toda gravação de veículo ou cliente feita por uma integração
            conectada via chave de API — sucesso ou erro, com o motivo.
            Mostrando as últimas {syncLogs.length}.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-elevated">
          <SyncLogTable logs={syncLogs} />
        </div>
      </div>
    </div>
  );
}
