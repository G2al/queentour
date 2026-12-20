import "server-only";
import { ApiError, getAgencyCoins, getAgencyProfile, getPackage, getPackageFilters, getPackages, type PackageQuery } from "@/lib/api";
import { getAgencyToken } from "@/lib/session";
import { isAgencyUser } from "@/app/data/travelPackages";

export async function getServerPackages(params: PackageQuery = {}) {
  const token = await getAgencyToken();
  try { return await getPackages(params, token); }
  catch (error) { if (token && error instanceof ApiError && error.status === 401) return getPackages(params); throw error; }
}
export async function getServerPackageFilters() {
  const token = await getAgencyToken();
  try { return await getPackageFilters(token); }
  catch (error) { if (token && error instanceof ApiError && error.status === 401) return getPackageFilters(); throw error; }
}
export async function getServerPackage(slug: string) {
  const token = await getAgencyToken();
  try { return await getPackage(slug, token); }
  catch (error) { if (token && error instanceof ApiError && error.status === 401) return getPackage(slug); throw error; }
}
export async function getCurrentAgency() {
  return (await getAgencySession()).user;
}

export async function getAgencySession() {
  const token = await getAgencyToken();
  if (!token) return { user: null, invalid: false };
  try {
    const user = await getAgencyProfile(token);
    // Un account senza agenzia (es. amministratore) non ha sessione nell'area agenzie: il cookie va tolto.
    return isAgencyUser(user) ? { user, invalid: false } : { user: null, invalid: true };
  }
  catch (error) { return { user: null, invalid: error instanceof ApiError && error.status === 401 }; }
}

/** Wallet dell'agenzia collegata, oppure null (non agenzia, sessione scaduta o servizio non raggiungibile). */
export async function getServerCoins() {
  const token = await getAgencyToken();
  if (!token) return null;
  try { return await getAgencyCoins(token); } catch { return null; }
}
