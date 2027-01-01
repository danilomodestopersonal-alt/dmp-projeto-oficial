import type {NextRequest} from "next/server";
import {keyAction93} from "@/lib/passkeys93";

export const runtime = "nodejs";
export function POST(req:NextRequest) {return keyAction93(req,false);}
