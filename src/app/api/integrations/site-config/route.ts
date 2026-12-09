import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkIntegrationKey } from "@/lib/integration-auth";
import { getSocialLinks } from "@/lib/repo/marketing";
import { COMPANY } from "@/lib/brand";

/**
 * Public details the website shows: social media links and the Google
 * Business Profile, edited in Marketing → Settings. Read by the website's
 * Netlify function with the integration key.
 */
export async function GET(req: NextRequest) {
  const auth = checkIntegrationKey(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const links = await getSocialLinks();
  return NextResponse.json({
    company: {
      name: COMPANY.legalName || COMPANY.name,
      phone: COMPANY.phone,
      whatsapp: COMPANY.whatsapp,
      email: COMPANY.email,
    },
    social: links,
  });
}
