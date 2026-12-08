import { Children, cloneElement, isValidElement, type ReactNode, type ReactElement, type ReactPortal } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "./locale";
import { english } from "./translations";

export function translate(text: string, locale: Locale): string {
  if (locale === "it") return text;
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return text;
  const value = english[normalized];
  if (value) return text.replace(text.trim(), value);
  return text.replace(/Minimo (\d+) notti/g, "Minimum $1 nights").replace(/(\d+) giorni \/ (\d+) notti/g, "$1 days / $2 nights")
    .replace(/hotel \+ volo per (\d+) notti/g, "hotel + flight for $1 nights").replace(/Camera (\d+)/g, "Room $1").replace(/Persona (\d+)/g, "Guest $1")
    .replace(/Viaggiatore (\d+)/g, "Traveller $1").replace(/(\d+) notti/g, "$1 nights").replace(/da (\d)/g, "from $1")
    .replace(/ · transfer incluso/g, " · transfer included").replace(/^a persona · /, "per person · ")
    .replace(/ · max (\d+) persone · supplemento /, " · up to $1 guests · supplement ").replace(/ \/ persona \/ notte$/, " / person / night")
    .replace(/Fino a /g, "Up to ").replace(/posti/g, "seats").replace(/Quota Adulto/g, "Adult rate").replace(/Quota Bambino/g, "Child rate").replace(/Quota Infant/g, "Infant rate")
    .replace(/^Adulti/, "Adults").replace(/^Bambini/, "Children").replace(/^Camere/, "Rooms").replace(/^Età bambino /, "Child age ")
    .replace(/(\d+) stelle/g, "$1 stars").replace(/(\d+) stella/g, "$1 star").replace(/(\d+) anni/g, "$1 years").replace(/(\d+) anno/g, "$1 year");
}

// Translates rendered React text and accessible labels; input values, URLs and API data stay intact.
export function localize(node: ReactNode, locale: Locale): ReactNode {
  if (locale === "it") return node;
  if (typeof node === "string") return translate(node, locale);
  if (Array.isArray(node)) return Children.map(node, child => localize(child, locale));
  if (node && typeof node === "object" && "$$typeof" in node && node.$$typeof === Symbol.for("react.portal")) {
    const portal = node as unknown as ReactPortal & { containerInfo: Element | DocumentFragment };
    return createPortal(localize(portal.children, locale), portal.containerInfo, portal.key);
  }
  if (!isValidElement(node)) return node;
  const element = node as ReactElement<Record<string, unknown>>;
  const props: Record<string, unknown> = {};
  for (const key of ["placeholder", "title", "alt", "aria-label"]) if (typeof element.props[key] === "string") props[key] = translate(element.props[key] as string, locale);
  if (element.props.children != null) props.children = localize(element.props.children as ReactNode, locale);
  return cloneElement(element, props);
}
