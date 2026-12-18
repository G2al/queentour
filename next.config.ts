import type { NextConfig } from "next";

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  { protocol: "https", hostname: "queentouradmin.deviommi.it", pathname: "/storage/**" },
  { protocol: "http", hostname: "127.0.0.1", port: "8000", pathname: "/storage/**" },
  { protocol: "http", hostname: "localhost", port: "8000", pathname: "/storage/**" },
  { protocol: "https", hostname: "picsum.photos", pathname: "/**" },
];

if (process.env.API_URL) {
  const backendUrl = new URL(process.env.API_URL);
  remotePatterns.push({
    protocol: backendUrl.protocol === "https:" ? "https" : "http",
    hostname: backendUrl.hostname,
    port: backendUrl.port,
    pathname: "/storage/**",
  });
}

// Next 16 non ottimizza immagini da indirizzi locali. Con il backend sulla stessa macchina (sviluppo, o API_URL
// interno al server) lo permettiamo: remotePatterns limita comunque le richieste a /storage/** di quell'host.
const backendHost = process.env.API_URL ? new URL(process.env.API_URL).hostname : "";
const localBackend = ["127.0.0.1", "localhost", "::1", "[::1]"].includes(backendHost);

const nextConfig: NextConfig = {
  images: {
    remotePatterns,
    dangerouslyAllowLocalIP: localBackend,
  },
};

export default nextConfig;
