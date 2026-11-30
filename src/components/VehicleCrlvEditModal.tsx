"use client";

import { useActionState, useEffect } from "react";
import {
  updateVehicleCrlv,
  type VehicleCrlvFormState,
} from "@/app/(app)/documentos/veiculos/crlv/actions";
import ModalBackdrop from "@/components/ModalBackdrop";

const inputClass =
  "rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent";

type Vehicle = Record<string, unknown> & { id: string };

function str(v: unknown): string {
  return v == null ? "" : String(v);
}

export default function VehicleCrlvEditModal({
  vehicle,
  onClose,
}: {
  vehicle: Vehicle;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<VehicleCrlvFormState, FormData>(
    updateVehicleCrlv,
    null,
  );

  const saved = state?.ok === true;

  // Depois de salvar, mostra a confirmação por um instante e fecha sozinho.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(onClose, 1400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  return (
    <ModalBackdrop onClose={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-lg flex-col gap-3 rounded-xl border border-line bg-elevated p-6 shadow-lg"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-ink">CRLV — {str(vehicle.plate) || "veículo"}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-ink-muted hover:text-ink"
          >
            Fechar
          </button>
        </div>

        {saved ? (
          <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
            ✓ CRLV atualizado com sucesso.
          </p>
        ) : (
          <form action={formAction} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={vehicle.id} />

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Renavam
              <input
                name="renavam"
                placeholder="00000000000"
                defaultValue={str(vehicle.renavam)}
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Código de segurança (CLA)
              <input
                name="security_code"
                placeholder="AAAAAAAAAA"
                defaultValue={str(vehicle.security_code)}
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Validade do licenciamento
              <input
                name="license_expiry"
                type="date"
                defaultValue={str(vehicle.license_expiry)}
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Exercício
              <input
                name="licensing_year"
                type="number"
                placeholder="2026"
                defaultValue={str(vehicle.licensing_year)}
                className={inputClass}
              />
            </label>

            <label className="col-span-full flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Restrições
              <input
                name="restrictions"
                placeholder="Restrições/observações do documento"
                defaultValue={str(vehicle.restrictions)}
                className={inputClass}
              />
            </label>

            {state?.error && (
              <p className="col-span-full text-sm text-red-600">{state.error}</p>
            )}

            <div className="col-span-full flex items-center gap-3">
              <button
                type="submit"
                disabled={pending}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-strong disabled:opacity-50"
              >
                {pending ? "Salvando..." : "Salvar"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-sm text-ink-muted hover:text-ink"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalBackdrop>
  );
}
