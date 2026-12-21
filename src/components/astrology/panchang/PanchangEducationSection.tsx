import React from 'react';
import { BookOpen } from 'lucide-react';

const IMPORTANCE_TOPICS = [
  {
    title: 'Meaning & The Five Limbs (Panchanga)',
    body: 'Panchang (literally "five limbs") is the classical Vedic lunisolar almanac combining Tithi (lunar day), Vaar (sunrise-to-sunrise weekday), Nakshatra (lunar mansion), Yoga (lunisolar angular sum), and Karana (half-tithi). Together, these five astronomical markers map the daily rhythm of the Sun and Moon for your exact geographic location.',
  },
  {
    title: 'Marriage & Vivaha Planning',
    body: 'Families and Vedic scholars traditionally consult Panchang alongside individual Janam Kundlis to review favourable lunar days, supportive Nakshatras, and clean Muhurat windows when selecting wedding dates and engagement rituals. It serves as a cultural and astrological timing framework rather than a guarantee of relationship outcomes.',
  },
  {
    title: 'Business & New Ventures',
    body: 'Many entrepreneurs check Tithi, Nakshatra, Abhijit Muhurat, and Rahu Kaal before signing agreements, launching a storefront, or beginning a new financial cycle. Reviewing daily Panchang helps people align important milestones with traditional auspicious windows while pairing sound practical planning.',
  },
  {
    title: 'Naming Ceremony (Namakaran)',
    body: 'In Vedic tradition, the baby’s birth Nakshatra and Pada recorded in the Panchang help guide traditional phonetic syllables (Aksharas) and calm, auspicious timings for the Namakaran sanskar and early family blessings.',
  },
  {
    title: 'Travel & Journeys (Yatra)',
    body: 'Travelers historically check daily Vaar, Nakshatra, Chandrabalam, and inauspicious daytime intervals such as Rahu Kaal or Gulika Kaal when scheduling major departures, pilgrimages, or relocations.',
  },
  {
    title: 'Fasting, Vrats & Festivals',
    body: 'Hindu vrats and sacred observances—including Ekadashi, Pradosh Vrat, Sankashti Chaturthi, Purnima, Amavasya, and major festivals—are anchored to exact local Tithi transitions at sunrise, Pradosh twilight, or Nishita midnight. Automatic location-based Panchang ensures accurate dates for your city.',
  },
];

const PANCHANG_FAQS = [
  {
    q: 'How is Today Panchang calculated automatically?',
    a: 'Every Tithi, Nakshatra, Yoga, Karana, sunrise, sunset, moonrise, moonset, Muhurat, Vedic Clock Ghati, planetary longitude, and Lagna chart is computed dynamically using Drik Ganita astronomical positions (VSOP87/ELP-2000) with Lahiri (Chitrapaksha) Ayanamsha for your selected date, coordinates, and IANA timezone.',
  },
  {
    q: 'Why do Panchang timings differ from city to city?',
    a: 'Local sunrise and sunset depend on geographic latitude and longitude. Because Hindu Vaar, Brahma Muhurat, Abhijit Muhurat, Rahu Kaal, Yamaganda, Gulika Kaal, Vedic Clock Ghatis, and the Ascendant (Lagna) are anchored to local horizon times, changing your city automatically recalculates every window.',
  },
  {
    q: 'What is the difference between Purnimanta and Amanta lunar months?',
    a: 'Both calendars agree during Shukla Paksha (waxing fortnight). During Krishna Paksha (waning fortnight), the North Indian Purnimanta calendar begins the next month right after Purnima, whereas the South and West Indian Amanta calendar keeps the current month until Amavasya. ASTRO MILAAN displays both for clarity.',
  },
  {
    q: 'Why are Yamaghanta and Yamaganda listed separately?',
    a: 'Yamaganda is calculated as one of 8 equal daytime segments between sunrise and sunset, while Yamaghanta (like Kantaka/Mrityu and Kaalvela/Ardhayaam) is calculated from the 15-part Muhurta daytime division. On Wednesdays, Yamaghanta falls on the 8th Muhurta—the same midday slot as Abhijit Muhurat—which is why Abhijit is traditionally avoided on Wednesdays.',
  },
  {
    q: 'Why can festival or fasting dates vary slightly by region or tradition?',
    a: 'Traditional Panchangs may follow Smarta vs. Vaishnava Ekadashi rules, local sunrise vs. twilight/Nishita Tithi prevalence, or regional Surya Siddhanta vs. Drik Ganita conventions. ASTRO MILAAN follows Drik Ganita (Lahiri) and discloses the exact evaluation rule alongside each festival and vrat.',
  },
];

export const PanchangEducationSection: React.FC = () => {
  return (
    <section
      aria-labelledby="panchang-importance-heading"
      className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm space-y-6"
    >
      <div>
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
            Vedic Almanac Guide
          </p>
          <h2
            id="panchang-importance-heading"
            className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
          >
            <BookOpen className="w-5 h-5 text-[#B47A1E] shrink-0" />
            What Is the Importance of Panchang?
          </h2>
          <p className="text-sm text-[#5C3A1E] mt-2 leading-relaxed max-w-4xl">
            Across Indian households and classical Jyotish traditions, the daily Panchang offers a structured,
            astronomy-based calendar for harmonizing daily commitments, cultural ceremonies, and spiritual observances
            with local solar and lunar cycles.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {IMPORTANCE_TOPICS.map((topic) => (
            <article
              key={topic.title}
              className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/45 p-4 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-base font-serif font-bold text-[#6B2B12]">{topic.title}</h3>
                <p className="text-sm text-[#5C3A1E] mt-2 leading-relaxed">{topic.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="pt-5 border-t border-[#EFE0BC]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
          Calculation Methodology &amp; Regional Conventions
        </p>
        <h3 className="text-lg sm:text-xl font-serif font-bold text-[#6B2B12] mt-0.5">
          Panchang Frequently Asked Questions
        </h3>
        <div className="mt-3.5 space-y-2.5">
          {PANCHANG_FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/35 px-4 py-3"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-sm font-bold text-[#6B2B12]">
                <span>{item.q}</span>
                <span className="text-[#B47A1E] text-base font-bold shrink-0 group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[#5C3A1E] leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </div>

      <p className="pt-4 border-t border-[#EFE0BC] text-xs text-[#7A5433] leading-relaxed">
        ASTRO MILAAN computes all daily Panchang timings astronomically using Lahiri (Chitrapaksha) Ayanamsha and
        Drik Ganita positions for your selected city and timezone. Panchang insights are provided for cultural,
        devotional, and reflective guidance and do not promise or guarantee specific life outcomes.
      </p>
    </section>
  );
};
