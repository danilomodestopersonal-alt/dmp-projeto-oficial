import { isAuthorized } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { getStoredBackup, restoreBackup, validateRestore } from "@/lib/backup";

import { sameOrigin } from "@/lib/widget/devices";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { message: "Sessão inválida. Entre novamente no DMP." },
      { status: 401 }
    );
  }
  if (!sameOrigin(request)) return NextResponse.json({ok:false,error:"Origem inválida."},{status:403});
  try {
    const body = await request.json();
    let input: unknown = body?.backup;
    if (!input && body?.backupId) input = await getStoredBackup(String(body.backupId));
    if (!input) return NextResponse.json({ ok: false, error: "Backup não informado." }, { status: 400 });
    const envelope=validateRestore(input);
    if (body.preview === true) return NextResponse.json({ok:true,preview:{checksum:envelope.checksum,createdAt:envelope.createdAt,rows:envelope.rowCount,excluded:envelope.excludedIds.length}});
    if (body.confirmation !== "RESTAURAR" || body.checksum !== envelope.checksum) {
      return NextResponse.json({ok:false,error:"Confira a prévia e confirme a restauração."},{status:409});
    }
    const result = await restoreBackup(envelope);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Erro ao restaurar backup do DMP:", error);
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Erro ao restaurar backup." }, { status: 400 });
  }
}
