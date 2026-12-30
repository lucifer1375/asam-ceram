import type { Env } from "../_lib/env";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const [cats, brands] = await Promise.all([
    env.DB.prepare("SELECT slug, name_fa FROM categories ORDER BY sort_order ASC, id ASC").all<any>(),
    env.DB.prepare("SELECT slug, name_fa, is_exclusive FROM brands ORDER BY is_exclusive DESC, sort_order ASC, id ASC").all<any>(),
  ]);
  return new Response(
    JSON.stringify({
      categories: cats.results || [],
      brands: brands.results || [],
    }),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      },
    }
  );
};