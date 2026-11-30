"use client";

import { useState } from "react";
import FilterableTable from "@/components/FilterableTable";
import CustomerCnhEditModal from "@/components/CustomerCnhEditModal";
import RecordViewModal from "@/components/RecordViewModal";
import { EyeIcon, PencilIcon } from "@/components/icons";

type Column = { key: string; label: string };
type Row = Record<string, unknown> & { id: string };

export default function CnhTable({
  columns,
  rows,
  defaultVisible,
  emptyMessage,
}: {
  columns: Column[];
  rows: Row[];
  defaultVisible: string[];
  emptyMessage?: string;
}) {
  const [viewing, setViewing] = useState<Row | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);

  return (
    <>
      <FilterableTable
        columns={columns}
        rows={rows}
        defaultVisible={defaultVisible}
        emptyMessage={emptyMessage}
        searchKeys={["full_name", "cpf", "cnh_number"]}
        searchPlaceholder="Pesquisar por nome, CPF ou nº da CNH..."
        renderRowActions={(row) => (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewing(row)}
              aria-label="Visualizar CNH"
              title="Visualizar"
              className="text-ink-muted hover:text-ink"
            >
              <EyeIcon />
            </button>
            <button
              type="button"
              onClick={() => setEditing(row)}
              aria-label="Editar CNH"
              title="Editar"
              className="text-ink-muted hover:text-accent"
            >
              <PencilIcon />
            </button>
          </div>
        )}
      />

      {viewing && (
        <RecordViewModal
          title="CNH"
          columns={columns}
          row={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
        />
      )}

      {editing && (
        <CustomerCnhEditModal customer={editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
