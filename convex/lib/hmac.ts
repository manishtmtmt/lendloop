// HMAC-SHA256 signing with the Web Crypto API, which Convex runs natively.

const encoder = new TextEncoder();

function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) {
    return null;
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

// The timestamp is signed with the body, so an old request cannot be sent
// again with a new timestamp.
function signedText(timestamp: string, body: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(`${timestamp}.${body}`);
}

export async function signPayload(
  secret: string,
  timestamp: string,
  body: string,
): Promise<string> {
  const key = await importKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    signedText(timestamp, body),
  );
  return toHex(signature);
}

// crypto.subtle.verify compares in constant time, so the check does not leak
// how much of a forged signature was right.
export async function isValidSignature(
  secret: string,
  timestamp: string,
  body: string,
  signatureHex: string,
): Promise<boolean> {
  const signature = fromHex(signatureHex);
  if (signature === null) {
    return false;
  }
  const key = await importKey(secret);
  return await crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    signedText(timestamp, body),
  );
}
