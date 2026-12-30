export interface Env {
  DB: D1Database;
  ADMIN_SETUP_KEY?: string;
  SITE_URL?: string;
  CV_URL?: string;
  APP_VERSION?: string;
  ASSETS?: { fetch: (request: Request | string) => Promise<Response> };
}
