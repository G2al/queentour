import "server-only";
import { cookies } from "next/headers";
import { localeCookie, validLocale } from "./locale";
export async function getLocale() { return validLocale((await cookies()).get(localeCookie)?.value); }
