"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

// `ok` distingue "acabou de salvar com sucesso" do estado inicial (null) —
// mesmo padrão usado em cadastros/veiculos actions.ts.
export type VehicleCrlvFormState = { error?: string; ok?: true } | null;

export async function updateVehicleCrlv(
  _prevState: VehicleCrlvFormState,
  formData: FormData,
): Promise<VehicleCrlvFormState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Veículo inválido." };
  }

  const renavam = String(formData.get("renavam") ?? "").trim();
  const securityCode = String(formData.get("security_code") ?? "").trim();
  const licenseExpiry = String(formData.get("license_expiry") ?? "").trim();
  const licensingYearRaw = String(formData.get("licensing_year") ?? "").trim();
  const restrictions = String(formData.get("restrictions") ?? "").trim();

  const supabase = createAdminClient();
  const workspaceId = process.env.DEFAULT_WORKSPACE_ID!;

  const { error } = await supabase
    .from("vehicles")
    .update({
      renavam: renavam || null,
      security_code: securityCode || null,
      license_expiry: licenseExpiry || null,
      licensing_year: licensingYearRaw ? Number(licensingYearRaw) : null,
      restrictions: restrictions || null,
    })
    .eq("id", id)
    .eq("workspace_id", workspaceId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/documentos/veiculos/crlv");
  return { ok: true };
}
