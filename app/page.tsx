// app/page.tsx
import { getAllServices } from "@/lib/store";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialServices = getAllServices();
  return <Dashboard initialServices={initialServices} />;
}
