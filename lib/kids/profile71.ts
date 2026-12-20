import type { KidsStudent } from "@/types/kids";

// A máscara é apenas de exibição. Números incompletos ou de outros países
// continuam disponíveis como foram preenchidos, inclusive ao editar.
export function displayPhone71(value = "") {
  const raw = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return value;
  const digits = raw.replace(/\D/g, "");
  const international = /^55\d{10,11}$/.test(digits);
  if (raw.startsWith("+") && !international) return value;
  const local = international ? digits.slice(2) : digits;
  if (local.length !== 10 && local.length !== 11) return value;
  return (international ? "+55 " : "") + "(" + local.slice(0, 2) + ") " +
    local.slice(2, -4) + "-" + local.slice(-4);
}

// Uma criança pode ter contatos diferentes em duas matrículas.
// Só propague os campos de contato que o professor realmente editou.
export function profileChanges71(profile: KidsStudent, original: KidsStudent) {
  const patch = { ...profile };
  for (const key of [
    "motherName", "motherPhone", "fatherName", "fatherPhone",
    "primaryContact", "financialResponsible",
  ] as const) {
    if (profile[key] === original[key]) delete patch[key];
  }
  return patch;
}
