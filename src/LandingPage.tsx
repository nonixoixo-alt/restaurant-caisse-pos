/// <reference types="vite/client" />
import { Download } from "lucide-react";
import LandingGallery from "./components/LandingGallery";

const DOWNLOAD_URL = "https://drive.google.com/uc?export=download&id=1v6WXq4EXZR_abH_tK3ZtitEPMUz3WpjK";

const heroFiles = import.meta.glob<string>(
  "./assets/landing-gallery/pos-01.{png,jpg,jpeg,webp}",
  { eager: true, import: "default" }
);
const heroImage = Object.values(heroFiles)[0];

const features = [
  ["في المطعم، للأخذ، والتوصيل", "كل أنواع الطلبات في شاشة واحدة."],
  ["الدفع نقداً أو بالدين", "تتبّع حسابات الزبائن بسهولة."],
  ["طباعة حرارية", "تذكرة واضحة على طابعة 80mm."],
  ["تقرير يومي", "اعرف مبيعات يومك ثم أغلقه."],
  ["إدارة المنتجات", "عدّل الأصناف والأسعار بنفسك."],
];

const css = `
@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;800&display=swap');
.landing{font-family:'Tajawal',sans-serif;scroll-behavior:smooth}
.landing h1,.landing h2,.landing h3{color:#fff;font-family:inherit}
`;

function DownloadButton() {
  return (
    <a
      href={DOWNLOAD_URL}
      className="inline-flex items-center gap-3 rounded-xl bg-[#2DD4BF] px-8 py-4 text-lg font-extrabold hover:bg-[#5EEAD4] transition-colors"
      style={{ color: "#06201C" }}
    >
      <Download size={22} />
      تحميل البرنامج
    </a>
  );
}

export default function LandingPage() {
  return (
    <div dir="rtl" className="landing h-screen overflow-y-auto bg-[#0B1220] text-white">
      <style>{css}</style>

      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-5">
        <div className="text-xl font-extrabold" style={{ color: "#fff" }} dir="ltr">
          Restaurant Caisse <span style={{ color: "#2DD4BF" }}>POS</span>
        </div>
        <a href="#gallery" className="text-sm" style={{ color: "#CBD5E1" }}>
          صور البرنامج
        </a>
      </header>

      <main>
        <section className="max-w-6xl mx-auto grid items-center gap-12 px-6 py-12 md:py-20 lg:grid-cols-2">
          <div className="text-center lg:text-right">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-6" style={{ lineHeight: 1.35 }}>
              كاشير مطعمك،
              <br />
              سريع ومنظّم من أول طلب
            </h1>
            <p className="text-lg leading-8 mb-8" style={{ color: "#CBD5E1" }}>
              سجّل الطلبات، اطبع التذاكر، وتابع مبيعات اليوم من مكان واحد.
            </p>
            <DownloadButton />
            <p className="mt-4 text-sm" style={{ color: "#94A3B8" }}>
              Windows 32-bit و 64-bit
            </p>
          </div>

          {heroImage && (
            <img
              src={heroImage}
              alt="شاشة الكاشير في Restaurant Caisse POS"
              className="w-full rounded-2xl border border-white/15 shadow-2xl shadow-teal-500/20"
            />
          )}
        </section>

        <section className="px-6 py-12">
          <div
            className="max-w-md mx-auto bg-[#F8F6F0] px-7 py-8 shadow-2xl"
            style={{ color: "#17202E" }}
          >
            <h2 className="text-center text-2xl font-extrabold mb-6" style={{ color: "#17202E" }}>
              ماذا يقدّم لك البرنامج؟
            </h2>
            {features.map(([title, text]) => (
              <div key={title} className="border-t-2 border-dashed border-black/20 py-4">
                <h3 className="font-extrabold text-lg" style={{ color: "#17202E" }}>
                  {title}
                </h3>
                <p className="text-sm mt-1" style={{ color: "#475569" }}>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <div id="gallery">
          <LandingGallery title="شاهد البرنامج من الداخل" />
        </div>

        <section className="text-center px-6 py-16 border-t border-white/10">
          <h2 className="text-3xl font-extrabold mb-7">جاهز لتنظيم مطعمك؟</h2>
          <DownloadButton />
        </section>
      </main>

     <footer className="text-center px-6 py-8 border-t border-white/10">
  <p className="text-base" style={{ color: "#CBD5E1" }}>
    تصميم وتطوير{" "}
    <span className="font-extrabold" style={{ color: "#2DD4BF" }}>
      ياسين مسامح
    </span>
  </p>
  <p className="mt-2 text-sm" style={{ color: "#64748B" }}>
    © 2027 Restaurant Caisse POS · جميع الحقوق محفوظة
  </p>
</footer>
</div>
  );
}
