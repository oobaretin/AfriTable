import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { FoundersNote } from "@/components/home/FoundersNote";
import { BookingDrawerWrapper } from "@/components/booking/BookingDrawerWrapper";
import { fraunces } from "@/lib/landing-fonts";
import { MotionLayoutGroup } from "@/components/motion/MotionLayoutGroup";
import "@/styles/site-typography.css";

type SiteLayoutProps = {
  children: React.ReactNode;
};

export function SiteLayout({ children }: SiteLayoutProps) {
  return (
    <>
      <MotionLayoutGroup>
        <div className={`site-typography ${fraunces.variable} flex min-h-screen flex-col`}>
          <Navbar />
          <div className="flex-1 pt-24">{children}</div>
          <Footer />
          <FoundersNote />
        </div>
      </MotionLayoutGroup>
      <BookingDrawerWrapper />
    </>
  );
}
