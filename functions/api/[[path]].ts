// Cloudflare Pages Function to proxy API requests to Worker
export async function onRequest(context: any) {
  const { request, env } = context;

  // Get the path after /api/
  const url = new URL(request.url);
  const apiPath = url.pathname;

  // Proxy to the worker.
  // 👉 Set WORKER_URL as a Cloudflare Pages environment variable to YOUR
  //    deployed Worker URL (e.g. https://runplan-api.<your-subdomain>.workers.dev).
  const workerUrl = `${env.WORKER_URL}${apiPath}${url.search}`;

  console.log("Proxying:", apiPath, "→", workerUrl);

  // For webhook endpoints, we need to preserve the raw body exactly as received
  // because Stripe calculates signatures on the raw bytes
  let bodyToForward: ReadableStream | ArrayBuffer | string | undefined;

  if (request.method !== "GET" && request.method !== "HEAD") {
    if (apiPath === "/api/webhook") {
      // For webhooks, forward the raw body stream without modification
      bodyToForward = request.body;
    } else {
      // For other endpoints, text is fine
      bodyToForward = await request.text();
    }
  }

  // Forward the request to the worker
  const response = await fetch(workerUrl, {
    method: request.method,
    headers: request.headers,
    body: bodyToForward,
  });

  // Return the worker's response
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}
