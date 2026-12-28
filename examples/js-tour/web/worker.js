// The page's server on Cloudflare. `../page/api.blood` decides every answer.
import { handle } from "./target/js/tour/api.js";

const LONGEST = 100_000;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const body = request.body ? await request.text() : "";
    if (body.length > LONGEST) return new Response("Too long.", { status: 413 });
    try {
      const answer = await handle({ method: request.method, path: url.pathname, ms: Math.min(Number(url.searchParams.get("ms")) >>> 0, 5000), body });
      return new Response(answer.body, { status: answer.status, headers: { "content-type": answer.kind, "cache-control": "no-store" } });
    } catch (error) {
      // Such as the crash someone asked for on the page.
      console.log(String(error));
      return new Response("The server stopped.", { status: 500 });
    }
  },
};
