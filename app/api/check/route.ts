// app/api/check/route.ts
import { NextResponse } from "next/server";
import { getAllServices, updateService } from "@/lib/store";
import { performHealthCheck } from "@/lib/healthcheck";

export async function POST() {
  const services = getAllServices();

  const results = await Promise.all(
    services.map(async (svc) => {
      const result = await performHealthCheck(svc.url);
      return updateService(svc.id, result);
    })
  );

  return NextResponse.json(results);
}
