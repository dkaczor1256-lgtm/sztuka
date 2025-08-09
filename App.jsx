
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

/**
 * Prototyp strony "Sztuka Pływania"
 * - animowany hero z video tłem (placeholder) + gradientowy nagłówek
 * - parallax + pływające bąbelki
 * - licznik do nowego semestru + personalizowane powitanie
 * - tryb jasny/ciemny (zapamiętywany)
 * - sekcja z dynamicznym harmonogramem + licznik wolnych miejsc
 * - formularz zapisów (MVP – bez backendu; mock zapisu + hook pod integrację)
 * - slider opinii (Swiper)
 */

// === USTAWIENIA BRANDU ===
const BRAND = {
  blue: "#7BB5E8",
  darkBlue: "#2E73B6",
  pink: "#F2A9D9",
  navy: "#0E2A47",
};

// przykładowe grupy
const GROUPS = [
  { id: "mon-1630-kids", label: "Dzieci 5–9 lat (Pn 16:30)", day: "Pn", time: "16:30", pool: "Os. Handlowe 4", level: "dzieci", capacity: 8, booked: 5 },
  { id: "mon-1715-adults", label: "Dorośli – triathlon (Pn 17:15)", day: "Pn", time: "17:15", pool: "Os. Handlowe 4", level: "dorośli", capacity: 10, booked: 7 },
  { id: "wed-1845-dzieci", label: "Dzieci 10–14 (Śr 18:45)", day: "Śr", time: "18:45", pool: "Os. Handlowe 4", level: "dzieci", capacity: 8, booked: 6 },
  { id: "thu-1900-adults", label: "Dorośli – podstawa (Czw 19:00)", day: "Czw", time: "19:00", pool: "Os. Handlowe 4", level: "dorośli", capacity: 10, booked: 9 },
  { id: "sun-1045-adults", label: "Dorośli – podstawa (Nd 10:45)", day: "Nd", time: "10:45", pool: "Os. Handlowe 4", level: "dorośli", capacity: 10, booked: 4 },
];

// start semestru (zmień według potrzeb)
const SEMESTER_START = new Date(new Date().getFullYear(), 8, 15, 8, 0, 0); // 15 wrz

const greetByTime = () => {
  const h = new Date().getHours();
  if (h < 12) return "Dzień dobry";
  if (h < 18) return "Dzień dobry";
  return "Dobry wieczór";
};

function useCountdown(target) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

const Toggle = ({ enabled, onChange }) => (
  <button
    onClick={onChange}
    className={`relative inline-flex h-8 w-16 items-center rounded-full transition shadow-sm ${enabled ? "bg-sky-500" : "bg-neutral-400"}`}
    aria-label="Przełącz tryb"
  >
    <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition ${enabled ? "translate-x-9" : "translate-x-1"}`} />
  </button>
);

export default function App() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("sp-theme");
    if (saved) setDark(saved === "dark");
  }, []);
  useEffect(() => {
    localStorage.setItem("sp-theme", dark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -40]);

  const countdown = useCountdown(SEMESTER_START);

  const [level, setLevel] = useState("all");
  const [day, setDay] = useState("all");
  const groups = useMemo(() => {
    return GROUPS.filter((g) => (level === "all" || g.level === level) && (day === "all" || g.day === day));
  }, [level, day]);

  const [bookings, setBookings] = useState({});
  const freeLeft = (g) => g.capacity - (g.booked + (bookings[g.id] || 0));

  const handleSubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const groupId = String(form.get("group"));
    if (!groupId) return;
    setBookings((prev) => ({ ...prev, [groupId]: (prev[groupId] || 0) + 1 }));
    alert("Dziękujemy! Zapis dodany (wersja demo). Integrację włączymy w kolejnej iteracji.");
    e.currentTarget.reset();
  };

  return (
    <div ref={ref} className="min-h-screen bg-white text-neutral-900 dark:bg-[#0e1a2b] dark:text-neutral-100">
      <style>{`
        :root{
          --brand-blue: ${BRAND.blue};
          --brand-dark: ${BRAND.darkBlue};
          --brand-pink: ${BRAND.pink};
          --brand-navy: ${BRAND.navy};
        }
        .text-gradient{
          background: linear-gradient(90deg, var(--brand-blue), var(--brand-pink));
          -webkit-background-clip: text; background-clip: text; color: transparent;
        }
        .btn{
          padding: 0.75rem 1.25rem; border-radius: 1rem; font-weight: 700;
          background-image: linear-gradient(90deg, var(--brand-blue), var(--brand-pink));
          color: white; display: inline-block; box-shadow: 0 4px 12px rgba(0,0,0,.08);
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .btn:hover{ transform: translateY(-1px); box-shadow: 0 8px 20px rgba(0,0,0,.12) }
        .bubble{ position:absolute; border-radius:9999px; opacity:.35; background:var(--brand-blue); filter: blur(1px); }
        @keyframes floatUp { 0%{ transform: translateY(0) } 100%{ transform: translateY(-120vh) } }
        .bubble-anim{ animation: floatUp linear infinite; }
        .card{ border-radius: 1.25rem; padding: 1.25rem; background: rgba(255,255,255,.7);
               backdrop-filter: blur(6px); border: 1px solid rgba(255,255,255,.25); }
        .dark .card{ background: rgba(255,255,255,.06); border-color: rgba(255,255,255,.15) }
      `}</style>

      <header className="sticky top-0 z-50 backdrop-blur bg-white/60 dark:bg-[#0e1a2b]/60 border-b border-black/5 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-4">
          <div className="font-extrabold tracking-wider text-xl">
            <span className="text-gradient">SZTUKA</span> PŁYWANIA
          </div>
          <nav className="ml-auto hidden md:flex gap-6 text-sm">
            <a href="#zapisy" className="hover:underline">Zapisy</a>
            <a href="#harmonogram" className="hover:underline">Harmonogram</a>
            <a href="#opinie" className="hover:underline">Opinie</a>
            <a href="#kontakt" className="hover:underline">Kontakt</a>
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-xs opacity-70 hidden sm:block">{greetByTime()}!</span>
            <Toggle enabled={dark} onChange={() => setDark(v => !v)} />
          </div>
        </div>
      </header>

      <section className="relative min-h-[72vh] overflow-hidden">
        <video
          className="absolute inset-0 h-full w-full object-cover opacity-70 dark:opacity-50"
          autoPlay loop muted playsInline
          src="https://cdn.coverr.co/videos/coverr-swimming-1378/1080p.mp4"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-white/20 to-white/80 dark:from-[#0e1a2b] dark:via-[#0e1a2b]/40 dark:to-[#0e1a2b]" />

        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="bubble bubble-anim"
            style={{
              left: `${(i * 83) % 100}%`,
              bottom: `-${Math.random() * 40}vh`,
              width: `${10 + (i % 5) * 8}px`,
              height: `${10 + (i % 5) * 8}px`,
              animationDuration: `${18 + (i % 5) * 4}s`,
              animationDelay: `${i * 0.8}s`,
              background: i % 2 ? "var(--brand-pink)" : "var(--brand-blue)",
            }}
          />
        ))}

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-20 pb-24">
          <motion.h1 style={{ y: y1 }} className="text-4xl sm:text-6xl font-black leading-tight drop-shadow-sm">
            <span className="text-gradient">Nauka pływania</span> dla dzieci i dorosłych
          </motion.h1>
          <motion.p style={{ y: y2 }} className="mt-5 max-w-2xl text-lg opacity-90">
            Profesjonalna technika, trenerzy z doświadczeniem, holistyczne podejście: pływanie + trening na lądzie + dietetyka.
          </motion.p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a href="#zapisy" className="btn">Zapisz się</a>
            <a href="#harmonogram" className="btn" style={{backgroundImage:'linear-gradient(90deg, #fff, #fff)', color:'#0ea5e9', border:'1px solid rgba(14,165,233,.25)'}}>Zobacz harmonogram</a>
          </div>

          <div className="mt-10 inline-flex items-center gap-6 card">
            <div className="text-sm opacity-70">Do startu nowego semestru:</div>
            <div className="flex gap-4 text-center">
              {[countdown.days, countdown.hours, countdown.minutes, countdown.seconds].map((val, i) => (
                <div key={i}>
                  <div className="text-3xl font-extrabold tabular-nums">{String(val).padStart(2,"0")}</div>
                  <div className="text-xs opacity-70">{["dni","godz","min","sek"][i]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="harmonogram" className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-black"><span className="text-gradient">Harmonogram</span> & wolne miejsca</h2>
          <div className="flex gap-3">
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="card">
              <option value="all">Poziom: wszystkie</option>
              <option value="dzieci">Dzieci</option>
              <option value="dorośli">Dorośli</option>
            </select>
            <select value={day} onChange={(e) => setDay(e.target.value)} className="card">
              <option value="all">Dzień: wszystkie</option>
              {Array.from(new Set(GROUPS.map((g) => g.day))).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((g) => (
            <motion.div key={g.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-lg">{g.label}</div>
                  <div className="text-sm opacity-70">{g.pool}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs opacity-70">Wolne miejsca</div>
                  <div className={`text-2xl font-extrabold ${freeLeft(g) <= 2 ? "text-red-500" : ""}`}>{freeLeft(g)}</div>
                </div>
              </div>
              <div className="mt-3 h-2 rounded bg-neutral-200/70 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full"
                  style={{ backgroundImage:'linear-gradient(90deg, var(--brand-blue), var(--brand-pink))', width: `${((g.booked + (bookings[g.id] || 0)) / g.capacity) * 100}%` }}
                />
              </div>
              <a href="#zapisy" className="mt-4 inline-block btn">Zapisz się</a>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="zapisy" className="bg-gradient-to-b from-white to-sky-50 dark:from-[#0e1a2b] dark:to-[#0e1a2b]">
        <div className="mx-auto max-w-4xl px-4 py-16">
          <h2 className="text-3xl font-black mb-2"><span className="text-gradient">Zapisy</span> na zajęcia</h2>
          <p className="opacity-80 mb-6">Wersja demo – po wysłaniu zobaczysz potwierdzenie. Zintegrowany zapis (e‑mail/Sheets/Stripe) dodamy w kolejnej iteracji.</p>
          <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-4 card">
            <div className="grid gap-2">
              <label className="text-sm opacity-70">Imię i nazwisko</label>
              <input required name="name" className="rounded-xl px-4 py-3 bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10" placeholder="Jan Kowalski" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm opacity-70">E‑mail</label>
              <input required type="email" name="email" className="rounded-xl px-4 py-3 bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10" placeholder="jan@przyklad.pl" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm opacity-70">Telefon</label>
              <input required name="phone" className="rounded-xl px-4 py-3 bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10" placeholder="+48 ..." />
            </div>
            <div className="grid gap-2">
              <label className="text-sm opacity-70">Wybierz grupę</label>
              <select required name="group" className="rounded-xl px-4 py-3 bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10">
                <option value="">— wybierz —</option>
                {GROUPS.map((g) => (
                  <option key={g.id} value={g.id} disabled={freeLeft(g) <= 0}>
                    {g.label} • wolne: {freeLeft(g)}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 grid gap-2">
              <label className="text-sm opacity-70">Wiadomość (opcjonalnie)</label>
              <textarea name="msg" rows={3} className="rounded-xl px-4 py-3 bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10" placeholder="Np. poziom pływania, preferencje godzinowe..." />
            </div>
            <div className="md:col-span-2 flex items-center justify-between gap-3">
              <div className="text-xs opacity-70">Wysyłając formularz wyrażasz zgodę na kontakt w sprawie zapisów.</div>
              <button className="btn">Wyślij zgłoszenie</button>
            </div>
          </form>
        </div>
      </section>

      <section id="opinie" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl font-black mb-6"><span className="text-gradient">Opinie</span> naszych kursantów</h2>
        <Swiper spaceBetween={16} slidesPerView={1} breakpoints={{ 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }}>
          {[1,2,3,4,5].map((i) => (
            <SwiperSlide key={i}>
              <div className="card h-full flex flex-col justify-between">
                <p className="text-sm">„Świetna atmosfera i konkretne wskazówki techniczne. Już po kilku zajęciach czułem wyraźny progres.”</p>
                <div className="mt-4 text-sm font-semibold">Kursant #{i}</div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      <footer id="kontakt" className="border-t border-black/5 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-12 grid md:grid-cols-2 gap-8 items-start">
          <div>
            <h3 className="text-xl font-black mb-2"><span className="text-gradient">Kontakt</span></h3>
            <p className="opacity-80">kontakt@sztukaplywania.pl<br/>+48 795 541 414</p>
            <div className="mt-6 flex gap-3">
              <a className="btn" href="#zapisy">Zapisz się</a>
              <a className="btn" href="#harmonogram">Harmonogram</a>
            </div>
          </div>
          <div className="card">
            <div className="text-sm opacity-70 mb-2">Mapa basenów (prototyp – w kolejnej iteracji wstawimy Leaflet z pinami)</div>
            <div className="aspect-video w-full rounded-2xl overflow-hidden">
              <iframe
                title="Mapa"
                className="h-full w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2561.300590309442!2d20.028!3d50.081!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x471644c6c6e5e2ad%3A0x0!2sOsiedle%20Handlowe%204%2C%20Kraków!5e0!3m2!1spl!2spl!4v1680000000000"
                allowFullScreen
              />
            </div>
          </div>
        </div>
        <div className="text-center text-xs opacity-60 pb-8">© {new Date().getFullYear()} Sztuka Pływania • Prototyp</div>
      </footer>
    </div>
  );
}
