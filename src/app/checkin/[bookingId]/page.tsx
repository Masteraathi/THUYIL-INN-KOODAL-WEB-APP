import { CustomerCheckinPortal } from "@/components/CustomerCheckinPortal";

export default async function CheckinBookingPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <CustomerCheckinPortal initialBookingRef={decodeURIComponent(bookingId)} />;
}
