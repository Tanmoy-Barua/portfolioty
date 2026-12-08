import { PortfolioView } from "@/components/PortfolioView";
import { getSite } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Page() {
  const site = await getSite();
  return <PortfolioView site={site} />;
}
