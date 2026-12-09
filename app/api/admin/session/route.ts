import { getAdminSession, isAdminAuthConfigured } from "@/src/lib/server/auth";
import { jsonNoStore } from "@/src/lib/server/http";

export async function GET() {
  const configured = isAdminAuthConfigured();
  const session = configured ? await getAdminSession() : null;
  return jsonNoStore({
    configured,
    authenticated: Boolean(session),
    email: session?.email ?? null,
  });
}
