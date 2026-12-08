import { NextRequest, NextResponse } from "next/server";
import { clearAgencyToken, getAgencyToken } from "@/lib/session";
import { ApiError, getPackage, getPackages } from "@/lib/api";
import { apiErrorResponse } from "@/lib/route-utils";
export async function GET(request: NextRequest) {
  try {
    const token = await getAgencyToken();
    const result = await getPackages({ destination: request.nextUrl.searchParams.get("destination") || "", search: (request.nextUrl.searchParams.get("search") || "").slice(0, 100), type: "Soggiorno", per_page: 15 }, token);
    const details = await Promise.all(result.data.map(item => getPackage(item.slug, token)));
    const hotels = new Map(details.filter(item => item.hotel).map(item => [item.hotel!.id, { value: item.hotel!.name, label: item.hotel!.name, detail: item.destination }]));
    return NextResponse.json({ data: [...hotels.values()] }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { if (error instanceof ApiError && error.status === 401) await clearAgencyToken(); return apiErrorResponse(error); }
}
