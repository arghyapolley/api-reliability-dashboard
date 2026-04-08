// app/api/services/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { deleteService, getService } from "@/lib/store";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const svc = getService(id);

  if (!svc) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  deleteService(id);
  return NextResponse.json({ success: true, id });
}
