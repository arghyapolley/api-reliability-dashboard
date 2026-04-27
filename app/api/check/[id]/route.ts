// app/api/check/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getService, updateService } from "@/lib/store";
import { performHealthCheck } from "@/lib/healthcheck";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const svc = getService(id);

  if (!svc) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const result = await performHealthCheck(svc.url);
  const updated = updateService(id, result);

  // if (!updated) {
  //   return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
  // }

  return NextResponse.json(updated);
}
