import type { Env } from "../../_lib/env";
import { base64ToUint8 } from "../../_lib/security";

// Serves images stored inside D1 media_blobs table — ZERO R2 required!
export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const id = String(params.id || "").trim();
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return new Response("Invalid media id", { status: 400 });
  }

  const row = await env.DB.prepare(
    "SELECT mime_type, data_base64 FROM media_blobs WHERE id = ?1"
  )
    .bind(id)
    .first<{ mime_type: string; data_base64: string }>();

  if (!row) {
    return new Response("Media not found", { status: 404 });
  }

  const bytes = base64ToUint8(row.data_base64);
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": row.mime_type || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
