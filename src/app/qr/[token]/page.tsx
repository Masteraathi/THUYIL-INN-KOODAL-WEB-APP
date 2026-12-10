import { QrVerifyView } from "@/components/QrVerifyView";
import { ensureStoreLoaded, getQrPassByToken, getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function QrTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await ensureStoreLoaded(true);
  const { token } = await params;
  const found = getQrPassByToken(decodeURIComponent(token));
  if (!found) {
    const snap = getSnapshot();
    return <QrVerifyView initialPass={null} hostel={snap.hostel} tokenInvalid />;
  }
  return <QrVerifyView initialPass={found.pass} hostel={found.hostel} />;
}
