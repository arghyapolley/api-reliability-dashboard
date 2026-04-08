// app/api/services/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getAllServices, addService } from "@/lib/store";
import { performHealthCheck } from "@/lib/healthcheck";
import { updateService } from "@/lib/store";

export async function GET() {
  return NextResponse.json(getAllServices());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, url } = body;

    if (!name || !url) {
      return NextResponse.json(
        { error: "name and url are required" },
        { status: 400 }
      );
    }

    const svc = addService(name, url);

    // Immediately run a health check on the new service
    const result = await performHealthCheck(svc.url);
    const updated = updateService(svc.id, result);

    return NextResponse.json(updated, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
