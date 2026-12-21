import { isValidSignature, signPayload } from "./hmac";

// The headers every request between Convex and n8n carries, in both
// directions.
export const SIGNATURE_HEADER = "x-lendloop-signature";
export const TIMESTAMP_HEADER = "x-lendloop-timestamp";
const SIGNATURE_PREFIX = "sha256=";

// A signed request older or newer than this is refused, so a captured
// request cannot be replayed later.
export const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

// The headers for a signed JSON body.
export async function createSignedHeaders(
  secret: string,
  body: string,
  now: number,
): Promise<Record<string, string>> {
  const timestamp = String(now);
  return {
    "content-type": "application/json",
    [TIMESTAMP_HEADER]: timestamp,
    [SIGNATURE_HEADER]: `${SIGNATURE_PREFIX}${await signPayload(secret, timestamp, body)}`,
  };
}

// Calls n8n with a signed JSON payload. The payload travels as a string
// inside the body, so n8n can check the exact text that was signed even
// after its webhook has parsed the JSON.
export async function postSignedPayload(
  url: string,
  secret: string,
  payload: unknown,
  now: number,
): Promise<Response> {
  const payloadText = JSON.stringify(payload);
  return await fetch(url, {
    method: "POST",
    headers: await createSignedHeaders(secret, payloadText, now),
    body: JSON.stringify({ payload: payloadText }),
  });
}

type VerifiedRequest =
  { ok: true; body: unknown } | { ok: false; status: 400 | 401; error: string };

// Checks the timestamp and signature, then parses the JSON body. The body is
// read as text first, because the signature covers the exact bytes sent.
export async function verifySignedRequest(
  request: Request,
  secret: string,
  now: number,
): Promise<VerifiedRequest> {
  const timestamp = request.headers.get(TIMESTAMP_HEADER);
  const signature = request.headers.get(SIGNATURE_HEADER);
  if (timestamp === null || signature === null) {
    return { ok: false, status: 401, error: "Missing signature." };
  }

  const sentAt = Number(timestamp);
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > MAX_CLOCK_SKEW_MS) {
    return { ok: false, status: 401, error: "Signature has expired." };
  }

  const body = await request.text();
  const isValid =
    signature.startsWith(SIGNATURE_PREFIX) &&
    (await isValidSignature(
      secret,
      timestamp,
      body,
      signature.slice(SIGNATURE_PREFIX.length),
    ));
  if (!isValid) {
    return { ok: false, status: 401, error: "Invalid signature." };
  }

  try {
    return { ok: true, body: JSON.parse(body) };
  } catch {
    return { ok: false, status: 400, error: "Body must be JSON." };
  }
}
