export async function onRequestGet() {
  return Response.json({ok:true,service:"GSA-1 Cloudflare Pages Functions",mode:"deterministic"});
}
