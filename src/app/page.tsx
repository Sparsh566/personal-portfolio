import { PortfolioShell } from "@/components/common/PortfolioShell";
import { getPublicPortfolioData } from "@/lib/portfolio-data";

export default async function Home() {
  const data = await getPublicPortfolioData();
  return <PortfolioShell data={data} />;
}
