import {
  Download,
  Monitor,
  Printer,
  ClipboardList,
  ShieldCheck,
  ArrowDownToLine,
} from "lucide-react";
import LandingGallery from "./components/LandingGallery";

const DOWNLOAD_URL = "https://drive.google.com/uc?export=download&id=1v6WXq4EXZR_abH_tK3ZtitEPMUz3WpjK";

export default function LandingPage() {
  return (
    <div dir="rtl" className="h-screen overflow-y-auto bg-[#090D14] text-white">

      <header className="flex items-center justify-between px-6 md:px-16 py-6 border-b border-white/10">
        <div className="text-xl font-extrabold tracking-tight">
          Restaurant <span className="text-emerald-400">POS</span>
        </div>

        <span className="text-sm text-gray-400">
          نظام إدارة المطاعم
        </span>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-20 text-center">

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-400 text-sm mb-8">
          <ShieldCheck size={17} />
          نظام متكامل لإدارة المطاعم
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-7">
          أدر مطعمك بذكاء
          <br />
          <span className="text-emerald-400">
            وتحكم في كل شيء بسهولة
          </span>
        </h1>

        <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-8 mb-10">
          برنامج كاشير احترافي يساعدك على إدارة المبيعات
          والطلبات والتوصيل والطاولات والتقارير اليومية
          من مكان واحد.
        </p>

        <a
          href={DOWNLOAD_URL}
          className="inline-flex items-center justify-center gap-3 bg-emerald-500 hover:bg-emerald-400 text-[#07110D] font-bold text-lg px-9 py-5 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
        >
          <Download size={23} />
          تحميل البرنامج الآن
        </a>

        <p className="text-gray-500 text-sm mt-5">
          Windows 64-bit · ملف التثبيت الكامل
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 mt-24 text-right">

          {[
            {
              icon: Monitor,
              title: "نظام الكاشير",
              desc: "إدارة المبيعات والعمليات اليومية."
            },
            {
              icon: ClipboardList,
              title: "إدارة الطلبات",
              desc: "تنظيم الطلبات ومتابعتها بسهولة."
            },
            {
              icon: Printer,
              title: "الطباعة",
              desc: "دعم الطابعات الحرارية."
            },
            {
              icon: ShieldCheck,
              title: "التقارير",
              desc: "متابعة الأداء والمبيعات."
            }
          ].map((item, index) => (
            <div
              key={index}
              className="bg-[#111A27] border border-white/10 rounded-2xl p-6"
            >
              <item.icon
                size={28}
                className="text-emerald-400 mb-5"
              />

              <h3 className="font-bold text-lg mb-3">
                {item.title}
              </h3>

              <p className="text-gray-400 text-sm leading-7">
                {item.desc}
              </p>
            </div>
          ))}

        </div>

        <div className="mt-20 border border-white/10 bg-[#111A27] rounded-2xl p-8">
          <ArrowDownToLine
            size={35}
            className="text-emerald-400 mx-auto mb-4"
          />

          <h2 className="text-2xl font-bold mb-4">
            ابدأ باستخدام برنامج الكاشير
          </h2>

          <p className="text-gray-400 mb-7">
            حمّل البرنامج وثبّته على حاسوب Windows.
          </p>

          <a
            href={DOWNLOAD_URL}
            className="inline-flex gap-2 items-center bg-emerald-500 text-black font-bold px-7 py-4 rounded-xl hover:bg-emerald-400"
          >
            <Download size={20} />
            تحميل البرنامج
          </a>
        </div>

      </main>

      <LandingGallery />

      <footer className="border-t border-white/10 text-center py-7 text-gray-500 text-sm">
        © 2027 Restaurant Caisse POS. All rights reserved.
      </footer>

    </div>
  );
}
