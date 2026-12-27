/**
 * Text that bot protection and overloaded sites show instead of the real page
 * ("verify you are human", Cloudflare checks, "heavy load"). Used to explain failures
 * in plain words instead of reporting them as bugs in your app or tests.
 */
export const BOT_CHECK =
  /verify you are human|performing security verification|checking your browser|attention required|request is being verified|too many requests|heavy load/i;
