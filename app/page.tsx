import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";
import { BookingShell } from "@/components/booking/booking-shell";
import { PromotionModal } from "@/components/booking/promotion-modal";
import { getPublicBookingData } from "@/lib/queries";
import { getPublicPromotionEnabled } from "@/lib/promotion-settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AGENDA TU CITA | VIP BARBERTOP"
};

export default async function HomePage() {
  const [bookingData, promotionEnabled] = await Promise.all([
    getPublicBookingData(),
    getPublicPromotionEnabled()
  ]);
  const { isConfigured, barbers, reservations, services, additionalServices, attentionConfigurations, week, weekOffset } = bookingData;

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <PromotionModal enabled={promotionEnabled} />
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-grain p-5 shadow-2xl shadow-black/20 sm:p-6 lg:p-8">
        <Logo
          title="VIP BARBER TOP"
          titleClassName="text-[clamp(1.7rem,5.8vw,4rem)] leading-none"
        />
        <p
          className="mx-auto mt-2 max-w-2xl text-pretty text-center text-sm font-semibold leading-relaxed text-accent sm:text-base"
          style={{ textShadow: "0 2px 2px rgba(0, 0, 0, 0.95)" }}
        >
          Elevate your look, ⭐️⭐️⭐️⭐️⭐️ service.
        </p>
      </section>

      <section id="reservas" className="mt-4 scroll-mt-6">
        <BookingShell
          isConfigured={isConfigured}
          barbers={barbers}
          reservations={reservations}
          services={services}
          additionalServices={additionalServices}
          attentionConfigurations={attentionConfigurations}
          week={week}
          weekOffset={weekOffset}
        />
      </section>
    </main>
  );
}
