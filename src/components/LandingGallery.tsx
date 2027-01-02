/// <reference types="vite/client" />
import { useEffect, useRef, useState } from "react";

// Picks up pos-01 … pos-13 from the folder. Missing files are simply skipped.
const files = import.meta.glob<string>(
  "../assets/landing-gallery/pos-*.{png,jpg,jpeg,webp}",
  { eager: true, import: "default" }
);
const images = Object.keys(files).sort().map((path) => files[path]);

const css = `
.lg{max-width:1100px;margin:0 auto;padding:48px 16px}
.lg h2{text-align:center;font-size:clamp(1.5rem,4vw,2.25rem);font-weight:700;margin:0 0 24px}
.lg-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
@media(min-width:700px){.lg-grid{grid-template-columns:repeat(3,1fr);gap:16px}
.lg-grid button:first-child{grid-column:span 2;grid-row:span 2}}
.lg-grid button{padding:0;border:1px solid rgba(128,128,128,.35);border-radius:8px;overflow:hidden;cursor:zoom-in;background:rgba(128,128,128,.12);aspect-ratio:16/10}
.lg-grid img{width:100%;height:100%;object-fit:cover;display:block}
.lg-box{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:rgba(0,0,0,.94);color:#fff}
.lg-box img{position:absolute;inset:60px 8px 80px;width:calc(100% - 16px);height:calc(100% - 140px);object-fit:contain}
.lg-box button{position:absolute;width:48px;height:48px;border:0;border-radius:50%;background:rgba(255,255,255,.15);color:#fff;font-size:28px;cursor:pointer}
.lg-box span{position:absolute;bottom:28px;left:0;right:0;text-align:center;pointer-events:none}
`;

export default function LandingGallery({ title = "صور من البرنامج" }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef(0);
  const open = index !== null;

  const move = (step: number) =>
    setIndex((i) => (i === null ? i : (i + step + images.length) % images.length));

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (images.length === 0) return null;

  return (
    <section className="lg">
      <style>{css}</style>
      <h2>{title}</h2>
      <div className="lg-grid">
        {images.map((src, i) => (
          <button key={src} type="button" onClick={() => setIndex(i)} aria-label={`تكبير الصورة ${i + 1}`}>
            <img src={src} alt={`Restaurant Caisse POS ${i + 1}`} loading="lazy" />
          </button>
        ))}
      </div>

      {index !== null && (
        <dialog
          ref={dialog}
          className="lg-box"
          dir="ltr"
          onClose={() => setIndex(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") move(-1);
            if (e.key === "ArrowRight") move(1);
          }}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) move(dx > 0 ? -1 : 1);
          }}
        >
          <img src={images[index]} alt={`Restaurant Caisse POS ${index + 1}`} />
          <button type="button" style={{ top: 8, right: 8 }} onClick={() => setIndex(null)} aria-label="إغلاق">×</button>
          <button type="button" style={{ bottom: 16, left: 16 }} onClick={() => move(-1)} aria-label="السابقة">‹</button>
          <span>{index + 1} / {images.length}</span>
          <button type="button" style={{ bottom: 16, right: 16 }} onClick={() => move(1)} aria-label="التالية">›</button>
        </dialog>
      )}
    </section>
  );
}
