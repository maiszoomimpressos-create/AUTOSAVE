"use client";

import { useState } from "react";
import FilterableTable from "@/components/FilterableTable";
import VehicleCrlvEditModal from "@/components/VehicleCrlvEditModal";
import RecordViewModal from "@/components/RecordViewModal";
import { EyeIcon, PencilIcon } from "@/components/icons";

type Column = { key: string; label: string };
type Row = Record<string, unknown> & { id: string };

export default function CrlvTable({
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
        searchKeys={["plate", "renavam"]}
        searchPlaceholder="Pesquisar por placa ou renavam..."
        renderRowActions={(row) => (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewing(row)}
              aria-label="Visualizar CRLV"
              title="Visualizar"
              className="text-ink-muted hover:text-ink"
            >
              <EyeIcon />
            </button>
            <button
              type="button"
              onClick={() => setEditing(row)}
              aria-label="Editar CRLV"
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
          title="CRLV"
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
        <VehicleCrlvEditModal vehicle={editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
