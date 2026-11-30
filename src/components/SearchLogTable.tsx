import type { SearchLogEntry, SearchLogSource } from "@/lib/search-logs";

const RESOURCE_LABELS: Record<string, string> = {
  vehicles: "Veículo (placa)",
  customers: "Cliente",
};

// Fonte do resultado: nosso banco e o cache já pago aparecem como "Base
// local" (grátis) — só uma consulta nova de verdade é "API Brasil" (cobrou).
const SOURCE_LABELS: Record<Exclude<SearchLogSource, null>, string> = {
  database: "Base local",
  cache: "Base local (cache)",
  api: "API Brasil",
};

function sourceLabel(source: SearchLogSource): string {
  if (!source) return "—";
  return SOURCE_LABELS[source] ?? source;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCost(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function SearchLogTable({ logs }: { logs: SearchLogEntry[] }) {
  if (logs.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-sm text-ink-muted">
        Nenhuma busca registrada ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-sm">
        <thead>
          <tr className="border-b border-line text-left text-ink-muted">
            <th className="whitespace-nowrap px-4 py-3 font-medium">Data/hora</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Meio</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Tipo</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Consulta</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Resultado</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Origem</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Valor gasto</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id} className="border-b border-line last:border-0">
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                {formatDateTime(log.created_at)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">{log.channel}</td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                {RESOURCE_LABELS[log.resource] ?? log.resource}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{log.query}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {log.found ? (
                  <span className="text-green-600">Encontrado</span>
                ) : (
                  <span className="text-amber-600">Não encontrado</span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{sourceLabel(log.source)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{formatCost(log.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
