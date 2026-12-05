import { PROOF_MAX_BYTES } from "../../../shared/registrations";
import { imageExtension, putUploadedImage, readUploadedImage, sniffImage, type UploadedImage } from "../../lib/images";

/** Signup screenshots. Stored privately in R2; only organizers read them, through the API. */

export type ProofFile = UploadedImage;
export { sniffImage };

/** Reads the `proof` field of a multipart form. Null means missing, too big or not an image. */
export function readProof(value: unknown): Promise<ProofFile | null> {
  return readUploadedImage(value, PROOF_MAX_BYTES);
}

/** A random part in every key, so two uploads can never share (and later delete) the same file. */
export function proofKey(eventId: string, participantId: string, file: ProofFile): string {
  return `proofs/${eventId}/${participantId}-${crypto.randomUUID()}.${imageExtension(file.type)}`;
}

/**
 * Names one exact screenshot (the last part of its key). Organizers send it back when they review,
 * so an approval only ever applies to the image they actually looked at.
 */
export function proofVersionOf(key: string | null): string | null {
  return key ? key.slice(key.lastIndexOf("/") + 1) : null;
}

export function proofKeyFor(eventId: string, version: string): string {
  return `proofs/${eventId}/${version}`;
}

export function putProof(bucket: R2Bucket, key: string, file: ProofFile): Promise<void> {
  return putUploadedImage(bucket, key, file);
}
