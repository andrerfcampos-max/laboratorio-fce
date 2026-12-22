import { NextResponse } from "next/server";
import { syncFromOfficialGoogleSheet } from "@/lib/googleSheetsSync";

export const dynamic = "force-dynamic";

async function handleSync() {
  try {
    const result = await syncFromOfficialGoogleSheet();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao sincronizar planilha.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST() {
  return handleSync();
}

export async function GET() {
  return handleSync();
}
