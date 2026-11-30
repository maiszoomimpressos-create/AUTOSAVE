"use client";

import { useActionState, useEffect } from "react";
import {
  updateCustomerCnh,
  CNH_CATEGORY_VALUES,
  type CustomerCnhFormState,
} from "@/app/(app)/documentos/usuarios/cnh/actions";
import ModalBackdrop from "@/components/ModalBackdrop";

const inputClass =
  "rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent";

type Customer = Record<string, unknown> & { id: string };

function str(v: unknown): string {
  return v == null ? "" : String(v);
}

export default function CustomerCnhEditModal({
  customer,
  onClose,
}: {
  customer: Customer;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<CustomerCnhFormState, FormData>(
    updateCustomerCnh,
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
          <h3 className="font-medium text-ink">
            CNH — {str(customer.full_name) || "cadastro"}
          </h3>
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
            ✓ CNH atualizada com sucesso.
          </p>
        ) : (
          <form action={formAction} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={customer.id} />

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Número da CNH
              <input
                name="cnh_number"
                placeholder="00000000000"
                defaultValue={str(customer.cnh_number)}
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Categoria
              <select
                name="cnh_category"
                defaultValue={str(customer.cnh_category)}
                className={inputClass}
              >
                <option value="">Categoria (opcional)</option>
                {CNH_CATEGORY_VALUES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              UF emissora
              <input
                name="cnh_state"
                placeholder="PR"
                maxLength={2}
                defaultValue={str(customer.cnh_state)}
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              Validade
              <input
                name="cnh_expiry_date"
                type="date"
                defaultValue={str(customer.cnh_expiry_date)}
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
