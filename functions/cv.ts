import type { Env } from "./_lib/env";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  if (context.env.ASSETS) {
    const assetUrl = new URL("/cv.html", url.origin);
    return context.env.ASSETS.fetch(new Request(assetUrl.toString()));
  }
  return Response.redirect(`${url.origin}/cv.html`, 302);
};
