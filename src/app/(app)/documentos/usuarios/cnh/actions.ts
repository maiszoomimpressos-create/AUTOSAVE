"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

// `ok` distingue "acabou de salvar com sucesso" do estado inicial (null) —
// mesmo padrão usado em cadastros/veiculos actions.ts.
export type CustomerCnhFormState = { error?: string; ok?: true } | null;

export const CNH_CATEGORY_VALUES = ["A", "B", "AB", "C", "D", "E", "ACC"] as const;

export async function updateCustomerCnh(
  _prevState: CustomerCnhFormState,
  formData: FormData,
): Promise<CustomerCnhFormState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Cadastro inválido." };
  }

  const cnhNumber = String(formData.get("cnh_number") ?? "").trim();
  const categoryRaw = String(formData.get("cnh_category") ?? "").trim().toUpperCase();
  const cnhCategory = (CNH_CATEGORY_VALUES as readonly string[]).includes(categoryRaw)
    ? categoryRaw
    : null;
  const cnhState = String(formData.get("cnh_state") ?? "").trim().toUpperCase();
  const cnhExpiryDate = String(formData.get("cnh_expiry_date") ?? "").trim();

  const supabase = createAdminClient();
  const workspaceId = process.env.DEFAULT_WORKSPACE_ID!;

  const { error } = await supabase
    .from("customers")
    .update({
      cnh_number: cnhNumber || null,
      cnh_category: cnhCategory,
      cnh_state: cnhState || null,
      cnh_expiry_date: cnhExpiryDate || null,
    })
    .eq("id", id)
    .eq("workspace_id", workspaceId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/documentos/usuarios/cnh");
  return { ok: true };
}
