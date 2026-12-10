import { PortalEntry } from "@/components/PortalEntry";
import { getServerSession } from "@/lib/auth";
import { ensureStoreLoaded, getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [session] = await Promise.all([getServerSession(), ensureStoreLoaded(true)]);
  const initialSnapshot = getSnapshot();
  return <PortalEntry initialSession={session} initialSnapshot={initialSnapshot} />;
}
