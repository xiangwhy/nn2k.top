import type { APIRoute } from 'astro';

export const prerender = false;

// Only the fields the /ip/ page shows; `request.cf` is injected by Cloudflare.
type CfFields = {
  asn?: number;
  asOrganization?: string;
  country?: string;
  region?: string;
  city?: string;
  colo?: string;
  httpProtocol?: string;
  tlsVersion?: string;
};

export const GET: APIRoute = (context) => {
  const cf = (context.request as Request & { cf?: CfFields }).cf ?? {};

  // Local dev/preview has no Cloudflare headers, so clientAddress may throw.
  let ip: string | undefined;
  try {
    ip = context.clientAddress;
  } catch {
    ip = undefined;
  }

  const data = {
    ip,
    asn: cf.asn,
    org: cf.asOrganization,
    country: cf.country,
    region: cf.region,
    city: cf.city,
    colo: cf.colo,
    http: cf.httpProtocol,
    tls: cf.tlsVersion,
  };

  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
};
