const browserApiUrl =
  typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : "http://localhost:5000";

// Local web development uses port 5000 on the same host.
// Deployments and Android builds can set their backend URL explicitly.
export const API_URL = import.meta.env.VITE_API_URL || browserApiUrl;

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || API_URL;
