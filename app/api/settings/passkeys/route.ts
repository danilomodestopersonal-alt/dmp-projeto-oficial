import type {NextRequest} from "next/server";
import {keyAction93,keyStatus93} from "@/lib/passkeys93";

export const runtime = "nodejs";
export function GET(req:NextRequest) {return keyStatus93(req);}
export function POST(req:NextRequest) {return keyAction93(req,true);}
