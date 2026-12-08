import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import { searchCatalog, type SearchQuery } from "@/lib/search-catalog";
import { apiErrorResponse } from "@/lib/route-utils";
import { clearAgencyToken, getAgencyToken } from "@/lib/session";

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries()) as SearchQuery;
  const token = await getAgencyToken();
  try {
    return NextResponse.json(await searchCatalog(params, token));
  } catch (error) {
    if (token && error instanceof ApiError && error.status === 401) {
      await clearAgencyToken();
      try { return NextResponse.json(await searchCatalog(params)); } catch (retryError) { return apiErrorResponse(retryError); }
    }
    return apiErrorResponse(error);
  }
}
