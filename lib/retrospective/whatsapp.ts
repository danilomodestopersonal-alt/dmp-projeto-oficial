import { birthdayPhone } from "@/lib/birthday-whatsapp";

export const annualCaption = `Preparei pra você uma retrospectiva dos seus treinos de 2026! 💪

Te desejo uma excelente virada de ano! 🥂

Muito obrigado pela confiança no meu trabalho durante todo este ano!

Um grande abraço!`;

export function recipient(phone?: string) {
  const number = birthdayPhone(phone);
  if (!number) return null;
  const label = number.startsWith("55")
    ? `(${number.slice(2,4)}) ${number.slice(4,-4)}-${number.slice(-4)}` : "+" + number;
  return { number, label };
}

// The browser must still have focus when starting the clipboard operation.
// Never navigate to a chat before the copy is confirmed for this exact preview.
export async function openAnnualChat(
  number: string, message: string, file: File, signal: AbortSignal
): Promise<void> {
  const text = message.trim();
  if (!text || !/^\d{8,15}$/.test(number) || file.type !== "image/png" || !file.size) {
    throw Error("Confira o contato, a mensagem e a imagem antes de continuar.");
  }
  const target = "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
  signal.throwIfAborted();
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw Error("Este navegador não permite copiar a imagem. Baixe a arte em Arquivos.");
  }
  let tab: Window | null = null;
  const cancel = () => { if (tab && !tab.closed) tab.close(); };
  let copied: Promise<boolean>;
  try {
    copied = navigator.clipboard.write([new ClipboardItem({"image/png": file})])
      .then(() => true, () => false);
  } catch {
    throw Error("A cópia foi bloqueada. Permita a cópia de imagens e tente novamente.");
  }
  try {
    tab = window.open("", "_blank");
    if (!tab) throw Error("Permita abrir outra aba para o WhatsApp e tente novamente.");
    tab.opener = null;
    signal.addEventListener("abort", cancel, { once: true });
    if (!await copied) throw Error("A imagem não foi copiada. Não cole uma imagem antiga. Tente novamente ou baixe a arte em Arquivos.");
    signal.throwIfAborted();
    if (tab.closed) throw Error("A aba foi fechada. Tente novamente.");
    tab.location.replace(target);
  } catch (err) {
    cancel();
    throw err;
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}
