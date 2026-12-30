export const onRequestGet: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  url.pathname = "/cv.html";
  return context.env.ASSETS.fetch(new Request(url.toString(), context.request));
};