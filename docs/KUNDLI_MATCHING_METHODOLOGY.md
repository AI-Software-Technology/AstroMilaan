# ASTRO MILAAN — Kundli Matching (Ashtakoota Guna Milan) Calculation Methodology

This document records the exact astronomical inputs, classical North Indian Ashtakoota matrices, Dosha evaluation conventions, unknown-birth-time safeguards, and known regional school variations implemented in `src/utils/kundli/matchingEngine.ts`.

---

## 1. Astronomical Basis (Reused Canonical Engine)

All planetary longitudes, Moon signs (*Janma Rashi*), Nakshatras, Padas, Ascendants (*Lagna*), D9 Navamsa divisions, and Vimshottari Dasha timelines are computed exclusively by the existing `calculateKundli()` engine (`src/utils/kundliEngine.ts`):

- **Ephemeris:** `astronomy-engine` (VSOP87 planetary theory + ELP-2000/Chapront lunar theory + Mean Rahu/Ketu).
- **Ayanamsha:** Lahiri (Chitrapaksha) sidereal zodiac.
- **Timezone Resolution:** Historical IANA timezone offsets via `tz-lookup` and `Intl.DateTimeFormat`, including Daylight Saving Time (DST).
- **Houses:** Whole Sign (Rashi) house system when birth time is known. No Ascendant or houses are computed when birth time is marked unknown.

---

## 2. Ashtakoota Guna Milan (36-Point North Indian Convention)

Primary textual convention: **Classical North Indian *Muhurta Chintamani* (Vivaha Prakarana) & Parashari *Brihat Parashara Hora Shastra* (BPHS)**, aligned with standard North Indian Panchang tables (e.g., Drik Panchang).

**Directional Slot Convention:** Traditional Varna and Gana scoring contain asymmetric Groom vs. Bride rules. In this calculator, **Partner 1 (Groom slot)** is evaluated as the traditional Groom position and **Partner 2 (Bride slot)** as the traditional Bride position, regardless of the optional Gender field. This assumption is explicitly disclosed in every report's methodology/limitations section.

### 2.1 Varna Koota (Max: 1 Point)
- **Basis:** Moon Sign (*Janma Rashi*) element grouping:
  - Brahmin (Rank 4): Cancer, Scorpio, Pisces (Water)
  - Kshatriya (Rank 3): Aries, Leo, Sagittarius (Fire)
  - Vaishya (Rank 2): Taurus, Virgo, Capricorn (Earth)
  - Shudra (Rank 1): Gemini, Libra, Aquarius (Air)
- **Rule:** `Partner 1 (Groom slot) Rank >= Partner 2 (Bride slot) Rank` → **1 point**; otherwise **0 points**.

### 2.2 Vashya Koota (Max: 2 Points)
- **Basis:** Moon Sign 5-group Vashya classification (with classical 15° half-sign splits for Sagittarius and Capricorn):
  - **Chatushpada (Quadruped):** Aries, Taurus, Sagittarius `15°–30°`, Capricorn `0°–15°`
  - **Manava / Nara (Human):** Gemini, Virgo, Libra, Aquarius, Sagittarius `0°–15°`
  - **Jalachara (Aquatic):** Cancer, Pisces, Capricorn `15°–30°`
  - **Vanachara (Wild / Forest):** Leo
  - **Keeta (Insect):** Scorpio
- **Adopted Matrix (Standard North Indian / Drik Panchang symmetric 5×5 convention):**

| Group | Chatushpada | Manava | Jalachara | Vanachara | Keeta |
|---|---|---|---|---|---|
| **Chatushpada** | 2 | 1 | 1 | 0 | 1 |
| **Manava** | 1 | 2 | 0.5 | 0 | 1 |
| **Jalachara** | 1 | 0.5 | 2 | 1 | 1 |
| **Vanachara** | 0 | 0 | 1 | 2 | 0 |
| **Keeta** | 1 | 1 | 1 | 0 | 2 |

- **Known Regional School Variances:** Some regional Panchangs assign `1.5` instead of `0.5` for Manava–Jalachara, `0.5` for Chatushpada–Manava, or apply asymmetric *Bhakshya* (predator–prey) penalties for Vanachara–Chatushpada. Because traditions vary by `0.5–1.0` points on these pairs, users comparing against another regional Panchang may observe minor fractional differences.

### 2.3 Tara / Dina Koota (Max: 3 Points)
- **Basis:** Bidirectional 27-Nakshatra count modulo 9 (`1..9`).
- **Nine Taras (consistent naming across engine, UI, PDF, and guide):**
  1. `Janma` (Auspicious)
  2. `Sampat` (Auspicious)
  3. `Vipat` (Inauspicious)
  4. `Kshema` (Auspicious)
  5. `Pratyari` (Inauspicious)
  6. `Sadhaka` (Auspicious)
  7. `Naidhana (Vadha)` (Inauspicious)
  8. `Mitra` (Auspicious)
  9. `Ati-Mitra` (Auspicious)
- **Rule:** Both Bride→Groom and Groom→Bride auspicious → **3 points**; one direction auspicious → **1.5 points**; neither auspicious → **0 points**.
- *(Note: A minority of traditional texts treat Janma Tara = 1 as neutral/mixed; this engine follows the standard North Indian 6-auspicious set `{1, 2, 4, 6, 8, 9}`.)*

### 2.4 Yoni Koota (Max: 4 Points)
- **Basis:** 14 classical animal archetypes mapped across the 27 Nakshatras, scored using the standard symmetric 14×14 *Muhurta Chintamani* matrix (`4` same animal, `3` friendly, `2` neutral, `1` unfriendly, `0` sworn enemy).
- **Verified 7 Sworn-Enemy (`0`-point) Pairs:** Horse–Buffalo, Elephant–Lion, Sheep–Monkey, Serpent–Mongoose, Dog–Deer, Cat–Rat, Cow–Tiger.
- **Same-Animal Polarity Convention:** Follows the widely used North Indian simplified convention awarding `4` points for identical animal archetypes regardless of Male/Female Nakshatra Yoni gender. (Some classical lineages distinguish opposite-sex same-animal = `4` vs. same-sex same-animal = `3`; this convention is disclosed.)

### 2.5 Graha Maitri Koota (Max: 5 Points)
- **Basis:** Parashari *Naisargika Maitri* (natural planetary friendships from BPHS) between the two Moon sign rulers:
  - Same Lord or Mutual Friends → **5**
  - Friend–Neutral → **4**
  - Mutual Neutrals → **3**
  - Friend–Enemy → **1**
  - Neutral–Enemy → **0.5**
  - Mutual Enemies → **0**

### 2.6 Gana Koota (Max: 6 Points)
- **Basis:** Nakshatra temperament (`Deva`, `Manushya`, `Rakshasa`).
- **Adopted Matrix (Standard North Indian *Muhurta Chintamani* / Drik Panchang, Groom Row × Bride Column):**

| Groom (Partner 1) \ Bride (Partner 2) | Deva | Manushya | Rakshasa |
|---|---|---|---|
| **Deva** | 6 | 5 | 0 |
| **Manushya** | 6 | 6 | 0 |
| **Rakshasa** | 1 | 0 | 6 |

- **Known Regional School Variances:** Some commentaries award `1` point for `Deva Groom × Rakshasa Bride` or invert `Deva × Manushya` (`6` vs `5`) when using Bride-row orientation. This engine uses Groom-row × Bride-column (`Deva × Manushya = 5`, `Manushya × Deva = 6`, `Rakshasa × Deva = 1`, `Deva × Rakshasa = 0`).

### 2.7 Bhakoot Koota (Max: 7 Points)
- **Favorable Axes (7 points):** `1/1`, `1/7`, `3/11`, `4/10`.
- **Unfavorable Axes (0 points — Bhakoot Dosha):** `2/12` (Dwirdwadasha), `5/9` (Navapanchama), `6/8` (Shadashtaka).
- **Raw Score Convention:** Raw Ashtakoota score remains **0/7** even when cancellation applies (no artificial inflation of the numeric 36-point sum); cancellations are reported transparently alongside the score.
- **Documented Cancellation Checks (*Muhurta Chintamani* Vivaha Prakarana 6.32):**
  1. Same Moon Sign Lord (`Eka-Adhipatya`).
  2. Mutual Natural Planetary Friendship between Moon Sign Lords (`Graha Maitri = 5/5`).
  3. Mutual Navamsa (D9) Moon Lordship Friendship (`D9 Graha Maitri = 5/5`) — **strictly evaluated ONLY when both partners have known birth times**, because D9 Moon shifts every ~2.2 hours.
  4. When concurrent Nadi Dosha (`0/8`) is present, classical texts qualify Bhakoot cancellation; the report explicitly notes that astrologer review is recommended.

### 2.8 Nadi Koota (Max: 8 Points)
- **Basis:** Nakshatra Nadi (`Adi / Vata`, `Madhya / Pitta`, `Antya / Kapha`).
- **Rule:** Different Nadis → **8 points**; Same Nadi → **0 points** (Nadi Dosha).
- **Documented Cancellation Checks (*Muhurta Chintamani* Vivaha Prakarana 6.36 + Pada Vedha):**
  1. Same Moon Sign + Different Nakshatras → `Cancellation Indicated`.
  2. Different Moon Signs + Same Nakshatra → `Cancellation Indicated`.
  3. Same Moon Sign + Same Nakshatra + Different Padas:
     - **Evaluated ONLY when both partners have exact birth times** (Moon crosses a Pada ~every 6 hours).
     - Non-Vedha Pada pairs (`1–2`, `1–3`, `2–4`, `3–4`) → `Cancellation Indicated` (with note recommending scholarly verification).
     - **Pada Vedha pairs (`1–4` and `2–3`)** → **NOT automatically cancelled**; flagged as `Requires Astrologer Review` due to classical *Pada Vedha* disagreement among lineages.

---

## 3. Manglik (Kuja) Dosha Convention

- **House Convention:** Classical North Indian Parashari **5-house convention (`Houses 1, 4, 7, 8, and 12`)**.
- **House 2 Note:** Some South Indian and extended regional schools also evaluate Mars in House 2. This engine does **not** treat House 2 as a primary Manglik trigger; however, if Mars occupies House 2 from Lagna or Moon, an explicit informational observation is shown so families following the 6-house convention can consult an astrologer.
- **Lagna vs. Moon Chart Separation:**
  - **Primary Lagna Manglik** is evaluated strictly from Whole Sign houses relative to Ascendant (requires exact birth time).
  - **Secondary Chandra (Moon-chart) Manglik** is evaluated separately from Mars's sign distance from natal Moon (`[1, 4, 7, 8, 12]`), and explicitly marked `Uncertain (Time Unknown)` if birth time is unknown and Moon changes sign on the birth date.
- **Comparative Partner Statuses:**
  - `Inconclusive`: Either partner has unknown birth time (Lagna Manglik cannot be confirmed).
  - `Compatible`: Neither partner has Lagna Manglik (Chandra Manglik noted separately if present).
  - `Balanced (Both Active Manglik)`: Both partners have uncancelled (`Present`) Lagna Manglik.
  - `Mitigated`: Both partners have `Conditional` (individually mitigated) Lagna Manglik, OR the single Manglik partner has documented individual natal-chart cancellations (`Own Sign`, `Exalted`, `Moolatrikona`, specific sign-house exception, or benefic Jupiter conjunction/aspect).
  - `Requires Astrologer Review`:
    - One partner has Active (`Present`) Lagna Manglik and the other has `Conditional` (self-cancelled) Manglik — never automatically assumed to be fully balanced.
    - One partner has Active (`Present`) Lagna Manglik and the other is Non-Manglik, **only** if the non-Manglik partner has Saturn in the **exact same house** as the Manglik partner's Mars (a contested traditional comparative rule that requires human astrologer judgment rather than auto-cancellation).
  - `Mismatch Noted`: One partner has uncancelled (`Present`) Lagna Manglik and the other is Non-Manglik without same-house Saturn correspondence.
  - **Removed Over-Permissive Rule:** Arbitrary presence of Saturn, Rahu, or Ketu in *any* of houses `[1, 4, 7, 8, 12]` NEVER cancels a one-sided Manglik mismatch.

---

## 4. Unknown Birth Time Safeguards

When either partner has `timeUnknown = true`:
1. Ascendant (Lagna), 12 houses, and 7th-house analysis are withheld (never fabricated).
2. D9 Navamsa chart and D9 Moon are **withheld** for that partner (Moon shifts D9 sign every ~2.2 hours).
3. Noon-assumed D9 Moon is **never** used for Bhakoot cancellation.
4. Assumed Pada is **never** used for Nadi cancellation.
5. Lagna-based Manglik comparison is marked `Inconclusive`.
6. Vimshottari Mahadasha/Antardasha is flagged as **approximate / exact Antardasha unavailable** (birth time shifts Dasha balance significantly).
7. A 24-hour lunar motion scan (every 2 hours across the birth date) checks whether the Moon crosses a **Sign (Rashi)**, **Nakshatra**, **Pada**, or **15° Sagittarius/Capricorn Vashya** boundary, listing every potentially affected Koota clearly.
