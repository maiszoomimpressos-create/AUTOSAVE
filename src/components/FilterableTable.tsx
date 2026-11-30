"use client";

import { useMemo, useState } from "react";

type Column = { key: string; label: string };
type Row = Record<string, unknown> & { id: string };

function normalize(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s.-]/g, "");
}

export default function FilterableTable({
  columns,
  rows,
  defaultVisible,
  emptyMessage = "Nenhum registro ainda.",
  renderRowActions,
  searchKeys,
  searchPlaceholder = "Pesquisar...",
  dedupeKey,
  dedupeLabel = "registro",
}: {
  columns: Column[];
  rows: Row[];
  defaultVisible: string[];
  emptyMessage?: string;
  renderRowActions?: (row: Row) => React.ReactNode;
  /** Row keys to match against when the user types in the search box. */
  searchKeys?: string[];
  searchPlaceholder?: string;
  /** Row key whose repeated values should be collapsed to one row (keeps the first occurrence). */
  dedupeKey?: string;
  /** Noun used in the "mostrar só 1 por..." toggle label. */
  dedupeLabel?: string;
}) {
  const defaultSet = new Set(defaultVisible);
  const [visible, setVisible] = useState<Set<string>>(
    new Set(columns.filter((c) => defaultSet.has(c.key)).map((c) => c.key)),
  );
  const [filterOpen, setFilterOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dedupe, setDedupe] = useState(true);

  const activeColumns = columns.filter((c) => visible.has(c.key));

  const searchedRows = useMemo(() => {
    if (!searchKeys?.length) return rows;
    const needle = normalize(query);
    if (!needle) return rows;
    return rows.filter((row) =>
      searchKeys.some((key) => normalize(row[key]).includes(needle)),
    );
  }, [rows, searchKeys, query]);

  const duplicateCount = useMemo(() => {
    if (!dedupeKey) return 0;
    const seen = new Set<string>();
    let dupes = 0;
    for (const row of searchedRows) {
      const value = normalize(row[dedupeKey]);
      if (!value) continue;
      if (seen.has(value)) dupes += 1;
      else seen.add(value);
    }
    return dupes;
  }, [searchedRows, dedupeKey]);

  const visibleRows = useMemo(() => {
    if (!dedupeKey || !dedupe) return searchedRows;
    const seen = new Set<string>();
    return searchedRows.filter((row) => {
      const value = normalize(row[dedupeKey]);
      if (!value) return true;
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }, [searchedRows, dedupeKey, dedupe]);

  function toggle(key: string) {
    setVisible((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {searchKeys?.length ? (
        <div className="relative">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full max-w-sm rounded-lg border border-line bg-elevated px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>
      ) : null}

      {dedupeKey ? (
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          <input
            type="checkbox"
            checked={dedupe}
            onChange={(e) => setDedupe(e.target.checked)}
            className="accent-accent"
          />
          Mostrar só 1 por {dedupeLabel}
          {duplicateCount > 0 && (
            <span className="text-xs text-ink-muted">
              ({duplicateCount} duplicado{duplicateCount > 1 ? "s" : ""} escondido{duplicateCount > 1 ? "s" : ""})
            </span>
          )}
        </label>
      ) : null}

      <div className="flex flex-col gap-2 rounded-xl border border-line bg-elevated p-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setFilterOpen((v) => !v)}
            className="flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"
          >
            <span className={`transition-transform ${filterOpen ? "rotate-90" : ""}`}>
              ▶
            </span>
            Mostrar apenas estes dados
            <span className="text-xs text-ink-muted">
              ({activeColumns.length} de {columns.length})
            </span>
          </button>
          {filterOpen && (
            <div className="flex gap-3 text-xs">
              <button
                type="button"
                onClick={() => setVisible(new Set(columns.map((c) => c.key)))}
                className="text-accent hover:underline"
              >
                Marcar tudo
              </button>
              <button
                type="button"
                onClick={() => setVisible(new Set())}
                className="text-ink-muted hover:underline"
              >
                Limpar
              </button>
            </div>
          )}
        </div>
        {filterOpen && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
            {columns.map((col) => (
              <label key={col.key} className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={visible.has(col.key)}
                  onChange={() => toggle(col.key)}
                  className="accent-accent"
                />
                {col.label}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line bg-elevated">
        {activeColumns.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-ink-muted">
            Marque pelo menos um dado acima pra ver a lista.
          </p>
        ) : (
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr className="border-b border-line text-left text-ink-muted">
                {activeColumns.map((col) => (
                  <th key={col.key} className="whitespace-nowrap px-4 py-3 font-medium">
                    {col.label}
                  </th>
                ))}
                {renderRowActions && (
                  <th className="whitespace-nowrap px-4 py-3 font-medium">Ações</th>
                )}
              </tr>
            </thead>
            <tbody>
              {visibleRows.length > 0 ? (
                visibleRows.map((row) => (
                  <tr key={row.id} className="border-b border-line last:border-0">
                    {activeColumns.map((col, i) => (
                      <td
                        key={col.key}
                        className={`whitespace-nowrap px-4 py-3 ${
                          i === 0 ? "font-medium text-ink" : "text-ink-muted"
                        }`}
                      >
                        {row[col.key] != null ? String(row[col.key]) : "-"}
                      </td>
                    ))}
                    {renderRowActions && (
                      <td className="whitespace-nowrap px-4 py-3">{renderRowActions(row)}</td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={activeColumns.length + (renderRowActions ? 1 : 0)}
                    className="px-4 py-6 text-center text-ink-muted"
                  >
                    {query.trim() ? "Nenhum resultado para essa busca." : emptyMessage}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
