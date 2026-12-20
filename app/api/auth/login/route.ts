import { NextRequest, NextResponse } from "next/server";
import { loginAgency, logoutAgency } from "@/lib/api";
import { apiErrorResponse } from "@/lib/route-utils";
import { setAgencyToken } from "@/lib/session";
import { isAgencyUser } from "@/app/data/travelPackages";

/** Messaggio per chi accede con un account che non è di un'agenzia (es. amministratore del pannello). */
const NOT_AGENCY_MESSAGE = "Credenziali non valide per l’area agenzie: questo account non appartiene a un’agenzia di viaggio.";

export async function POST(request: NextRequest) {
  try {
    const result = await loginAgency(await request.json());
    // Il backend accetta anche gli amministratori: qui entrano solo le agenzie, e il token appena creato viene revocato.
    if (!isAgencyUser(result.user)) {
      await logoutAgency(result.token).catch(() => undefined);
      return NextResponse.json({ message: NOT_AGENCY_MESSAGE, errors: { email: [NOT_AGENCY_MESSAGE] } }, { status: 422 });
    }
    await setAgencyToken(result.token);
    return NextResponse.json({ user: result.user });
  } catch (error) { return apiErrorResponse(error); }
}
