/**
 * API Configuration - Environment-aware API URLs
 *
 * Handles API URL configuration for both local development and production
 * - Local: http://localhost:8787
 * - Production: Uses the deployed Cloudflare Worker URL
 */

// Production Cloudflare Worker URL.
// 👉 Set VITE_WORKER_URL in .env.local (see .env.example) to the URL of YOUR
//    deployed Worker, e.g. https://runplan-api.<your-subdomain>.workers.dev
//    No URL is hard-coded here on purpose.
const PRODUCTION_WORKER_URL: string = import.meta.env.VITE_WORKER_URL ?? "";

// Development local worker URL
const LOCAL_WORKER_URL = "http://localhost:8787";

/**
 * Get the API base URL based on the current environment
 * @returns The appropriate API base URL
 */
export function getApiBaseUrl(): string {
  // Check if we're in development mode
  const isDevelopment =
    import.meta.env.DEV || window.location.hostname === "localhost";

  // If VITE_API_URL is set and we're in dev, use it
  if (isDevelopment && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // In production or if VITE_API_URL is not set
  return isDevelopment ? LOCAL_WORKER_URL : PRODUCTION_WORKER_URL;
}

/**
 * Build a full API URL for a given endpoint
 * @param endpoint - The API endpoint (e.g., '/api/coaches')
 * @returns Full API URL
 */
export function getApiUrl(endpoint: string): string {
  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
}

/**
 * Check if we're running in development mode
 */
export function isDevelopment(): boolean {
  return import.meta.env.DEV || window.location.hostname === "localhost";
}

/**
 * Check if we're running in production mode
 */
export function isProduction(): boolean {
  return !isDevelopment();
}
