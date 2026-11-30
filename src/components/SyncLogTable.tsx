import type { SyncLogEntry } from "@/lib/sync-logs";

const RESOURCE_LABELS: Record<string, string> = {
  vehicles: "Veículo",
  customers: "Cliente",
};

const OPERATION_LABELS: Record<string, string> = {
  created: "Criado",
  updated: "Atualizado",
  error: "Erro",
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SyncLogTable({ logs }: { logs: SyncLogEntry[] }) {
  if (logs.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-sm text-ink-muted">
        Nenhuma gravação registrada ainda.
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
            <th className="whitespace-nowrap px-4 py-3 font-medium">Identificador</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Operação</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Resultado</th>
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
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{log.identifier}</td>
              <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                {OPERATION_LABELS[log.operation] ?? log.operation}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {log.success ? (
                  <span className="text-green-600">Sucesso</span>
                ) : (
                  <span className="text-red-600" title={log.error_message ?? undefined}>
                    Falhou{log.error_message ? `: ${log.error_message}` : ""}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
