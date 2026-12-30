import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { tehranOpenStatus } from "../_lib/jalali";
import { jsonResponse } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  return jsonResponse({
    name: s.site_name,
    short_name: s.site_short_name,
    phones: [s.phone_1, s.phone_2],
    instagram: s.instagram_handle,
    instagram_url: s.instagram_url,
    whatsapp_url: s.whatsapp_url,
    cv_url: s.cv_url,
    site_url: s.site_url,
    branches: {
      yazd: { label: s.yazd_label, maps_url: s.yazd_maps_url },
      qeshm: { label: s.qeshm_label, address: s.qeshm_address, maps_url: s.qeshm_maps_url },
    },
    hours: { morning: s.hours_morning, evening: s.hours_evening },
    tehran_status: tehranOpenStatus(),
  });
};
