import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { KundliChartSvg } from '../KundliChartSvg';
import { CanonicalKundliReport, DivisionalChartEntry, ZODIAC_SIGNS } from '../../../utils/kundliEngine';
import { VedicBirthFormPayload, VedicBirthInputForm } from './VedicBirthInputForm';
import { ClientPanelRenderOutput } from './ClientCalculatorsPanel';
import { useApp } from '../../../context/AppContext';

function scrollToResult() {
  if (typeof document === 'undefined') return;
  setTimeout(() => {
    const el = document.getElementById('calculator-result-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 80);
}

const ChartStyleSwitch: React.FC<{
  style: 'north' | 'south';
  onChange: (next: 'north' | 'south') => void;
}> = ({ style, onChange }) => (
  <div className="inline-flex p-1 rounded-xl bg-[#FFF6DF] border border-[#E5BE67]">
    {(['north', 'south'] as const).map(s => (
      <button
        key={s}
        type="button"
        onClick={() => onChange(s)}
        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
          style === s ? 'bg-[#6B2B12] text-[#FFFDF7]' : 'text-[#6B2B12] hover:bg-[#FFFDF7]'
        }`}
      >
        {s === 'north' ? 'North Indian' : 'South Indian'}
      </button>
    ))}
  </div>
);

export function useVedicCalculatorPanel(slug: string): ClientPanelRenderOutput | null {
  const { showToast } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');

  // Extra controls for specific Vedic calculators
  const [karakaScheme, setKarakaScheme] = useState<'7-planet' | '8-planet'>('7-planet');
  const [sadeSatiMode, setSadeSatiMode] = useState<'birth' | 'moon-sign'>('birth');
  const [sadeMoonSignIdx, setSadeMoonSignIdx] = useState<number>(0);
  const [sadeBirthYear, setSadeBirthYear] = useState<string>('1995');
  const [transitDate, setTransitDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [expandedMdIndex, setExpandedMdIndex] = useState<number | null>(0);
  const [expandedAdKey, setExpandedAdKey] = useState<string | null>(null);
  const [lastBirthPayload, setLastBirthPayload] = useState<VedicBirthFormPayload | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const reqSeqRef = useRef(0);

  React.useEffect(() => {
    setResult(null);
    setError(null);
    setLoading(false);
    setLastBirthPayload(null);
    setExpandedMdIndex(null);
    setExpandedAdKey(null);
  }, [slug]);

  const callApi = async (endpoint: string, body: Record<string, unknown>, key: 'result' | 'report' = 'result') => {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await resp.json().catch(() => ({}));
      if (seq !== reqSeqRef.current) return;
      if (!resp.ok) {
        setResult(null);
        setError(data.error || 'Calculation failed. Please verify your birth details.');
        return;
      }
      setResult(data[key]);
      scrollToResult();
    } catch {
      if (seq !== reqSeqRef.current) return;
      setResult(null);
      setError('Network error while contacting the Vedic ephemeris server. Please try again.');
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const handleExportBirthChartPdf = async () => {
    if (!lastBirthPayload) return;
    setExportingPdf(true);
    try {
      const resp = await fetch('/api/kundli/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...lastBirthPayload,
          fullName: lastBirthPayload.fullName || 'ASTRO MILAAN Birth Chart',
          chartStyle,
        }),
      });
      if (!resp.ok) {
        showToast('Unable to export Birth Chart PDF right now.', 'error');
        return;
      }
      const blob = await resp.blob();
      const cd = resp.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/.exec(cd);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = match?.[1] || `AstroMilaan_Natal_Chart_${lastBirthPayload.dob}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Birth Chart PDF downloaded!', 'success');
    } catch {
      showToast('Failed to download PDF report.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  // 2. ATMAKARAKA & DARAKARAKA CALCULATOR
  if (slug === 'atmakaraka-darakaraka-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Calculate Chara Karakas"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          extraFieldsSlot={
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-xs font-semibold text-[#5A2D18]">Jaimini Scheme:</span>
              <div className="inline-flex p-1 rounded-xl bg-[#FFF6DF] border border-[#E5BE67]">
                {(['7-planet', '8-planet'] as const).map(sc => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => {
                      setKarakaScheme(sc);
                      if (lastBirthPayload) {
                        callApi('/api/calculators/atmakaraka-darakaraka', {
                          ...lastBirthPayload,
                          scheme: sc,
                        });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      karakaScheme === sc ? 'bg-[#6B2B12] text-[#FFFDF7]' : 'text-[#6B2B12] hover:bg-[#FFFDF7]'
                    }`}
                  >
                    {sc === '7-planet' ? '7-Planet (Sun–Saturn)' : '8-Planet (Incl. Rahu)'}
                  </button>
                ))}
              </div>
            </div>
          }
          onSubmit={payload => {
            setLastBirthPayload(payload);
            callApi('/api/calculators/atmakaraka-darakaraka', { ...payload, scheme: karakaScheme });
          }}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-2">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">
                Atmakaraka (AK · Soul Significator)
              </div>
              <div className="text-3xl font-extrabold text-[#6B2B12]">
                {result.atmakaraka.planet} ({result.atmakaraka.hindiName})
              </div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                {result.atmakaraka.sign} · {result.atmakaraka.degreeFormatted} · {result.atmakaraka.dignity}
              </div>
              <p className="text-sm text-[#523A2B] leading-relaxed pt-1">
                {result.atmakarakaInterpretation}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-2">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">
                Darakaraka (DK · Spouse Significator)
              </div>
              <div className="text-3xl font-extrabold text-[#6B2B12]">
                {result.darakaraka.planet} ({result.darakaraka.hindiName})
              </div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                {result.darakaraka.sign} · {result.darakaraka.degreeFormatted} · {result.darakaraka.dignity}
              </div>
              <p className="text-sm text-[#523A2B] leading-relaxed pt-1">
                {result.darakarakaInterpretation}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
              Complete Chara Karaka Degree Ranking ({result.scheme} · {result.ayanamsha})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EED7A1] text-xs text-[#6B5748]">
                    <th className="py-2.5 pr-3">Karaka</th>
                    <th className="py-2.5 px-3">Planet</th>
                    <th className="py-2.5 px-3">Sign</th>
                    <th className="py-2.5 px-3">Degree</th>
                    <th className="py-2.5 px-3">House</th>
                    <th className="py-2.5 pl-3">Signification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3E5C2]">
                  {result.karakaTable.map((row: {
                    rank: number;
                    karakaCode: string;
                    karakaName: string;
                    planet: string;
                    sign: string;
                    degreeFormatted: string;
                    house: number | null;
                    role: string;
                    note?: string;
                  }) => (
                    <tr key={row.karakaCode} className={row.rank === 1 || row.karakaCode === 'DK' ? 'bg-[#FFF6DF]/70' : ''}>
                      <td className="py-3 pr-3 font-bold text-[#6B2B12]">
                        {row.karakaCode} · {row.karakaName}
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#6B2B12]">{row.planet}</td>
                      <td className="py-3 px-3 text-[#3A281E]">{row.sign}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#3A281E]">{row.degreeFormatted}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#3A281E]">{row.house ?? '—'}</td>
                      <td className="py-3 pl-3 text-xs text-[#523A2B]">
                        {row.role}
                        {row.note ? ` (${row.note})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 5. RISING SIGN (ASCENDANT / LAGNA)
  if (slug === 'rising-sign-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Calculate Rising Sign"
          requireExactTime={true}
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/rising-sign', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
                <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Vedic Ascendant (Udaya Lagna)</div>
                <div className="text-3xl font-extrabold text-[#6B2B12]">
                  {result.ascendant.sign} ({result.ascendant.hindiSign})
                </div>
                <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                  Degree: {result.ascendant.degree} · Lord: {result.ascendant.lord} · Nakshatra: {result.ascendant.nakshatra} (Pada {result.ascendant.pada})
                </div>
              </div>
              <p className="text-sm text-[#523A2B] leading-relaxed">
                <strong className="text-[#6B2B12]">Persona:</strong> {result.traits.persona} {result.traits.approach}
              </p>
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Element</div>
                  <div className="font-bold text-[#6B2B12]">{result.element}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Modality</div>
                  <div className="font-bold text-[#6B2B12]">{result.modality}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Moon / Sun</div>
                  <div className="font-bold text-[#6B2B12]">{result.moonSign} / {result.sunSign}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3 text-center">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#6B2B12]">Lagna Chart (D1)</span>
                <ChartStyleSwitch style={chartStyle} onChange={setChartStyle} />
              </div>
              <KundliChartSvg chart={result.d1Chart as DivisionalChartEntry} style={chartStyle} />
            </div>
          </div>

          <div className="space-y-3">
            <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
              12-House Whole Sign Framework
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
              {result.houses.map((h: { house: number; sign: string; lord: string; planets: string[] }) => (
                <div key={h.house} className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12] font-mono tabular-nums">
                    House {h.house} · {h.sign}
                  </div>
                  <div className="text-[#6B5748]">Lord: {h.lord}</div>
                  <div className="text-[#85420E] font-semibold">
                    {h.planets.length > 0 ? h.planets.join(', ') : 'Empty'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 6. RASHI CALCULATOR
  if (slug === 'rashi-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Calculate Vedic Rashi"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/rashi', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Janma Rashi (Moon Sign)</div>
              <div className="text-3xl font-extrabold text-[#6B2B12]">{result.rashi}</div>
              <div className="text-xl text-[#85420E] font-bold">{result.hindiRashi}</div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                Moon at {result.moonDegree} · Lord: {result.rashiLord}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Lunar Rashi &amp; Avakhada Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Nakshatra</div>
                  <div className="font-bold text-[#6B2B12]">{result.nakshatra} (P{result.pada})</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Birth Syllable</div>
                  <div className="font-bold text-[#6B2B12]">{result.birthSyllable}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Element (Tatva)</div>
                  <div className="font-bold text-[#6B2B12]">{result.element}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Varna / Gana</div>
                  <div className="font-bold text-[#6B2B12]">{result.avakhada.varna} · {result.avakhada.gana}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Yoni</div>
                  <div className="font-bold text-[#6B2B12]">{result.avakhada.yoni}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Nadi</div>
                  <div className="font-bold text-[#6B2B12]">{result.avakhada.nadi}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Paya</div>
                  <div className="font-bold text-[#6B2B12]">{result.avakhada.paya}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Ayanamsa</div>
                  <div className="font-bold text-xs text-[#6B2B12]">{result.metadata.ayanamsha}</div>
                </div>
              </div>
              {result.unknownTimeNote && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                  {result.unknownTimeNote}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 7. DASHA CALCULATOR
  if (slug === 'dasha-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Calculate Vimshottari Dasha"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/dasha', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          {/* Active 3-Tier Running Dasha */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-1">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Current Mahadasha</div>
              <div className="text-2xl font-extrabold text-[#6B2B12]">{result.currentMahadasha?.planet ?? '—'}</div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                {result.currentMahadasha?.startDate} → {result.currentMahadasha?.endDate}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-[#FFF6DF]/70 border border-[#E5BE67] space-y-1">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Current Antardasha (Bhukti)</div>
              <div className="text-2xl font-extrabold text-[#6B2B12]">{result.currentAntardasha?.planet ?? '—'}</div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                {result.currentAntardasha?.startDate} → {result.currentAntardasha?.endDate}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Current Pratyantardasha</div>
              <div className="text-2xl font-extrabold text-[#6B2B12]">{result.currentPratyantardasha?.planet ?? '—'}</div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                {result.currentPratyantardasha?.startDate} → {result.currentPratyantardasha?.endDate}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#E5BE67] text-xs sm:text-sm text-[#6B2B12]">
            <strong>Balance at Birth:</strong> {result.dashaBalanceAtBirth}
          </div>

          {/* Expandable 120-Year Mahadasha -> Antardasha -> Pratyantar Timeline */}
          <div className="space-y-3">
            <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
              Complete 120-Year Vimshottari Timeline (Click any row to inspect Antardasha &amp; Pratyantardasha)
            </h3>
            <div className="space-y-2">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {result.mahadashas.map((md: any, mdIdx: number) => {
                const isOpen = expandedMdIndex === mdIdx;
                return (
                  <div
                    key={`${md.planet}-${mdIdx}`}
                    className={`rounded-xl border ${
                      md.isCurrent ? 'border-[#D99A26] bg-[#FFF6DF]' : 'border-[#EED7A1] bg-[#FFFDF7]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMdIndex(isOpen ? null : mdIdx)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-bold text-[#6B2B12]">{md.planet} Mahadasha</span>
                        {md.isCurrent && (
                          <span className="text-xs font-bold text-[#9A5B13]">· Active Now</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#6B5748]">
                        <span>{md.startDate} – {md.endDate}</span>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-[#6B2B12]" /> : <ChevronDown className="w-4 h-4 text-[#6B2B12]" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 border-t border-[#F3E5C2] space-y-2">
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        {md.antardashas.map((ad: any, adIdx: number) => {
                          const adKey = `${mdIdx}-${adIdx}`;
                          const adOpen = expandedAdKey === adKey;
                          return (
                            <div key={adKey} className="rounded-lg border border-[#EED7A1] bg-[#FFFDF7]">
                              <button
                                type="button"
                                onClick={() => setExpandedAdKey(adOpen ? null : adKey)}
                                className="w-full px-3 py-2 flex items-center justify-between text-xs cursor-pointer hover:bg-[#FFF6DF]/70"
                              >
                                <span className="font-semibold text-[#6B2B12]">
                                  {md.planet} / {ad.planet} Antardasha {ad.isCurrent ? '· Active' : ''}
                                </span>
                                <span className="font-mono tabular-nums text-[#6B5748]">
                                  {ad.startDate} – {ad.endDate}
                                </span>
                              </button>
                              {adOpen && Array.isArray(ad.pratyantars) && (
                                <div className="px-3 pb-3 pt-1 border-t border-[#F3E5C2] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                  {ad.pratyantars.map((pd: any, pdIdx: number) => (
                                    <div
                                      key={pdIdx}
                                      className={`p-2 rounded border ${
                                        pd.isCurrent
                                          ? 'bg-[#FFF6DF] border-[#D99A26] font-bold text-[#6B2B12]'
                                          : 'bg-[#FFFDF7] border-[#F3E5C2] text-[#523A2B]'
                                      }`}
                                    >
                                      <div>{pd.planet} PD</div>
                                      <div className="text-[10px]">{pd.startDate} → {pd.endDate}</div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 8. NAKSHATRA CALCULATOR
  if (slug === 'nakshatra-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Calculate Janma Nakshatra"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/nakshatra', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">
                Nakshatra #{result.nakshatraNumber} of 27
              </div>
              <div className="text-3xl font-extrabold text-[#6B2B12]">{result.nakshatra}</div>
              <div className="text-sm font-bold text-[#85420E]">Pada {result.pada} of 4</div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                Lord: {result.lord} · Moon {result.moonDegree}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Janma Nakshatra Profile
              </h3>
              <p className="text-sm text-[#523A2B] leading-relaxed">{result.summary}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Presiding Deity</div>
                  <div className="font-bold text-[#6B2B12]">{result.deity}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Sacred Symbol</div>
                  <div className="font-bold text-[#6B2B12]">{result.symbol}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Associated Rashi</div>
                  <div className="font-bold text-[#6B2B12]">{result.rashi} ({result.hindiRashi})</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Gana / Yoni</div>
                  <div className="font-bold text-[#6B2B12]">{result.gana} · {result.yoni}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Nadi</div>
                  <div className="font-bold text-[#6B2B12]">{result.nadi}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Pada Naming Syllable</div>
                  <div className="font-bold text-[#6B2B12]">
                    {result.birthSyllable} (All: {result.syllables.join(', ')})
                  </div>
                </div>
              </div>
              {result.unknownTimeNote && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                  {result.unknownTimeNote}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 9. MANGAL DOSHA CALCULATOR
  if (slug === 'mangal-dosha-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Check Mangal Dosha"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/mangal-dosha', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
                <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Mangal Dosha (Kuja Dosha) Verdict</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#6B2B12]">{result.status}</div>
                <div className="text-xs text-[#6B5748]">
                  Mars in {result.marsPosition.sign} ({result.marsPosition.degree}) · {result.marsPosition.dignity}
                </div>
              </div>

              <p className="text-sm text-[#523A2B] leading-relaxed">{result.summary}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">From Lagna</div>
                  <div className="font-mono tabular-nums text-base font-bold text-[#6B2B12]">
                    House {result.chartChecks.fromLagna.house ?? 'Unknown'}
                  </div>
                  <div className="text-[#6B5748]">
                    {result.chartChecks.fromLagna.house === null
                      ? 'Needs exact birth time'
                      : result.chartChecks.fromLagna.northIndianTrigger
                      ? 'In Manglik house (1/4/7/8/12)'
                      : 'Outside 1/4/7/8/12'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">From Moon ({result.chartChecks.fromMoon.moonSign})</div>
                  <div className="font-mono tabular-nums text-base font-bold text-[#6B2B12]">
                    House {result.chartChecks.fromMoon.house}
                  </div>
                  <div className="text-[#6B5748]">
                    {result.chartChecks.fromMoon.trigger ? 'Moon-chart indicator' : 'Not triggered'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">From Venus ({result.chartChecks.fromVenus.venusSign})</div>
                  <div className="font-mono tabular-nums text-base font-bold text-[#6B2B12]">
                    House {result.chartChecks.fromVenus.house}
                  </div>
                  <div className="text-[#6B5748]">
                    {result.chartChecks.fromVenus.trigger ? 'Venus-chart indicator' : 'Not triggered'}
                  </div>
                </div>
              </div>

              {result.cancellations.length > 0 && (
                <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#E5BE67] space-y-1.5">
                  <h3 id="calculator-result-heading" className="text-sm font-bold text-[#6B2B12]">
                    Classical Cancellation / Mitigation Factors Detected
                  </h3>
                  <ul className="text-xs sm:text-sm text-[#523A2B] space-y-1">
                    {result.cancellations.map((c: string, i: number) => (
                      <li key={i}>• {c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-3 text-center">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#6B2B12]">Natal D1 Chart</span>
                <ChartStyleSwitch style={chartStyle} onChange={setChartStyle} />
              </div>
              <KundliChartSvg chart={result.d1Chart as DivisionalChartEntry} style={chartStyle} />
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 10. SHANI SADE SATI CALCULATOR
  if (slug === 'shani-sade-sati-calculator') {
    return {
      formSlot: (
        <div className="space-y-5">
          <div className="inline-flex p-1 rounded-xl bg-[#FFF6DF] border border-[#E5BE67]">
            {(['birth', 'moon-sign'] as const).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setSadeSatiMode(m);
                  setResult(null);
                  setError(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  sadeSatiMode === m ? 'bg-[#6B2B12] text-[#FFFDF7]' : 'text-[#6B2B12] hover:bg-[#FFFDF7]'
                }`}
              >
                {m === 'birth' ? 'By Birth Details' : 'By Moon Sign (Rashi)'}
              </button>
            ))}
          </div>

          {sadeSatiMode === 'birth' ? (
            <VedicBirthInputForm
              submitLabel="Check Shani Sade Sati"
              loading={loading}
              errorMessage={error}
              onInputChange={() => setResult(null)}
              onReset={() => {
                setResult(null);
                setError(null);
              }}
              onSubmit={payload =>
                callApi('/api/calculators/shani-sade-sati', { mode: 'birth', ...payload })
              }
            />
          ) : (
            <form
              onSubmit={e => {
                e.preventDefault();
                callApi('/api/calculators/shani-sade-sati', {
                  mode: 'moon-sign',
                  moonSignIndex: sadeMoonSignIdx,
                  birthYear: Number(sadeBirthYear) || 1995,
                });
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="sade-moon-select" className="block text-xs font-semibold text-[#5A2D18]">
                    Select Your Vedic Moon Sign (Janma Rashi)
                  </label>
                  <select
                    id="sade-moon-select"
                    value={sadeMoonSignIdx}
                    onChange={e => {
                      setSadeMoonSignIdx(Number(e.target.value));
                      setResult(null);
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    {ZODIAC_SIGNS.map(s => (
                      <option key={s.index} value={s.index}>
                        {s.en} ({s.hi})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sade-birth-year" className="block text-xs font-semibold text-[#5A2D18]">
                    Birth Year (Optional · Sets Cycle Range)
                  </label>
                  <input
                    id="sade-birth-year"
                    type="number"
                    min={1925}
                    max={2026}
                    value={sadeBirthYear}
                    onChange={e => {
                      setSadeBirthYear(e.target.value);
                      setResult(null);
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm font-mono tabular-nums text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  />
                </div>
              </div>
              {error && (
                <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] font-bold text-sm shadow-sm transition-colors cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin text-[#FFC43D]" /> : <Sparkles className="w-4 h-4 text-[#FFC43D]" />}
                  Check Sade Sati Timeline
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#DFB658] text-[#6B2B12] font-semibold text-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
              </div>
            </form>
          )}
        </div>
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="p-5 rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
            <div className="text-xs text-[#9A5B13] font-bold">
              Natal Moon: {result.moonSign} ({result.hindiMoonSign}) · Live Saturn ({result.currentSaturn.asOfDate}): {result.currentSaturn.sign} {result.currentSaturn.degree}
              {result.currentSaturn.isRetrograde ? ' (Retrograde)' : ''}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#6B2B12]">{result.currentStatusLabel}</div>
            <p className="text-sm text-[#523A2B] leading-relaxed pt-1">{result.currentPhaseSummary}</p>
          </div>

          <div className="space-y-4">
            <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
              Astronomically Computed Sade Sati Cycles (Rising · Peak · Setting)
            </h3>
            <div className="space-y-4">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {result.cycles.map((cycle: any) => (
                <div
                  key={cycle.cycleNumber}
                  className={`p-5 rounded-xl border ${
                    cycle.status === 'Currently Active'
                      ? 'bg-[#FFF6DF] border-[#D99A26]'
                      : 'bg-[#FFF6DF]/50 border-[#EED7A1]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EED7A1]">
                    <div className="font-bold text-[#6B2B12]">
                      Cycle #{cycle.cycleNumber} · {cycle.status}
                    </div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-[#6B5748]">
                      {cycle.startDate} → {cycle.endDate}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {cycle.phases.map((ph: any) => (
                      <div
                        key={ph.phase}
                        className={`p-3 rounded-lg border text-xs ${
                          ph.isCurrent
                            ? 'bg-[#FFFDF7] border-[#D99A26] ring-1 ring-[#D99A26]'
                            : 'bg-[#FFFDF7] border-[#EED7A1]'
                        }`}
                      >
                        <div className="font-bold text-[#6B2B12]">{ph.phase}</div>
                        <div className="text-[#9A5B13] mt-0.5">Saturn in {ph.saturnSign}</div>
                        <div className="font-mono tabular-nums text-[#523A2B] mt-1">
                          {ph.startDate} → {ph.endDate}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#6B5748]">{result.methodologyNote}</p>
        </div>
      ) : undefined,
    };
  }

  // 12. BIRTH / NATAL CHART CALCULATOR (Reuses /api/kundli/calculate & /api/kundli/pdf)
  if (slug === 'birth-natal-chart-calculator') {
    const kundliReport = result as CanonicalKundliReport | null;
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Generate Birth / Natal Chart"
          showNameField={true}
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
            setLastBirthPayload(null);
          }}
          onSubmit={payload => {
            setLastBirthPayload(payload);
            callApi('/api/kundli/calculate', { ...payload }, 'report');
          }}
        />
      ),
      resultSlot: kundliReport ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EED7A1]">
            <div>
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Natal Chart — {kundliReport.birthDetails.fullName}
              </h3>
              <p className="text-xs text-[#6B5748] mt-0.5">
                Lagna: <strong className="text-[#6B2B12]">{kundliReport.ascendant.sign}</strong> · Moon Rashi:{' '}
                <strong className="text-[#6B2B12]">{kundliReport.moonSign}</strong> · Sun Sign:{' '}
                <strong className="text-[#6B2B12]">{kundliReport.sunSign}</strong> · Running Dasha:{' '}
                <strong className="text-[#6B2B12]">
                  {kundliReport.currentMahadasha} / {kundliReport.currentAntardasha}
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ChartStyleSwitch style={chartStyle} onChange={setChartStyle} />
              <button
                type="button"
                onClick={handleExportBirthChartPdf}
                disabled={exportingPdf}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] font-bold text-xs shadow-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFC43D]" /> : <Download className="w-3.5 h-3.5 text-[#FFC43D]" />}
                Export PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] text-center space-y-2">
              <div className="text-sm font-bold text-[#6B2B12]">D1 Lagna / Rashi Chart</div>
              <KundliChartSvg chart={kundliReport.divisionalChartDetails.D1} style={chartStyle} />
            </div>
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] text-center space-y-2">
              <div className="text-sm font-bold text-[#6B2B12]">D9 Navamsa Chart</div>
              <KundliChartSvg chart={kundliReport.divisionalChartDetails.D9} style={chartStyle} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EED7A1] text-xs text-[#6B5748]">
                  <th className="py-2 pr-3">Planet</th>
                  <th className="py-2 px-3">Sign</th>
                  <th className="py-2 px-3">Degree</th>
                  <th className="py-2 px-3">Nakshatra (Pada)</th>
                  <th className="py-2 px-3">House</th>
                  <th className="py-2 px-3">Dignity</th>
                  <th className="py-2 pl-3">Motion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E5C2]">
                {kundliReport.planetaryPositions.map(p => (
                  <tr key={p.name}>
                    <td className="py-2.5 pr-3 font-bold text-[#6B2B12]">
                      {p.name} ({p.hindiName})
                    </td>
                    <td className="py-2.5 px-3 text-[#3A281E]">{p.sign}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#3A281E]">{p.degree}</td>
                    <td className="py-2.5 px-3 text-[#3A281E]">{p.nakshatra} (P{p.pada})</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#3A281E]">{p.house ?? '—'}</td>
                    <td className="py-2.5 px-3 text-[#3A281E]">{p.dignity}</td>
                    <td className="py-2.5 pl-3 text-xs text-[#6B5748]">
                      {p.isRetrograde ? 'Retrograde' : 'Direct'}
                      {p.isCombust ? ' · Combust' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 16. KAAL SARP DOSH CALCULATOR
  if (slug === 'kaal-sarp-dosh-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Check Kaal Sarp Dosh"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/kaal-sarp-dosh', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
                <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Kaal Sarp Axis Evaluation</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#6B2B12]">
                  {result.status} {result.present ? `— ${result.typeName}` : ''}
                </div>
                <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                  Rahu: {result.rahu.sign} {result.rahu.degree} · Ketu: {result.ketu.sign} {result.ketu.degree}
                </div>
              </div>

              <p className="text-sm text-[#523A2B] leading-relaxed">{result.axisDirection}</p>
              <p className="text-sm text-[#523A2B] leading-relaxed">{result.balancedGuidance}</p>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EED7A1] text-xs text-[#6B5748]">
                      <th className="py-2 pr-2">Planet</th>
                      <th className="py-2 px-2">Sign &amp; Degree</th>
                      <th className="py-2 px-2">Sidereal Lon.</th>
                      <th className="py-2 pl-2">Hemisphere Arc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3E5C2]">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {result.planetBreakdown.map((p: any) => (
                      <tr key={p.name}>
                        <td className="py-2 pr-2 font-bold text-[#6B2B12]">{p.name}</td>
                        <td className="py-2 px-2 font-mono tabular-nums text-[#3A281E]">{p.sign} {p.degree}</td>
                        <td className="py-2 px-2 font-mono tabular-nums text-[#3A281E]">{p.siderealLongitude.toFixed(2)}°</td>
                        <td className="py-2 pl-2 font-semibold text-[#85420E]">
                          {p.arc} {p.nearAxis ? '(Near Node)' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3 text-center">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#6B2B12]">Natal D1 Chart</span>
                <ChartStyleSwitch style={chartStyle} onChange={setChartStyle} />
              </div>
              <KundliChartSvg chart={result.d1Chart as DivisionalChartEntry} style={chartStyle} />
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 17. ISHTA DEVATA CALCULATOR
  if (slug === 'ishta-devata-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Find Ishta Devata"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          onSubmit={payload => callApi('/api/calculators/ishta-devata', { ...payload })}
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
                <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">
                  Jaimini Ishta Devata · Guided by {result.guidingPlanet}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#6B2B12]">{result.deityProfile.deity}</div>
                <div className="text-xs text-[#6B5748]">
                  Related Classical Forms: {result.deityProfile.altForms}
                </div>
              </div>

              {/* 4-Step Jaimini Chain */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[#6B5748]">1. Atmakaraka (D1)</div>
                  <div className="font-bold text-[#6B2B12] mt-0.5">
                    {result.atmakaraka.planet} ({result.atmakaraka.degree})
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[#6B5748]">2. Karakamsa (D9)</div>
                  <div className="font-bold text-[#6B2B12] mt-0.5">{result.karakamsa.sign}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[#6B5748]">3. 12th from AK (D9)</div>
                  <div className="font-bold text-[#6B2B12] mt-0.5">{result.twelfthFromKarakamsa.sign}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF1CC] border border-[#E5BE67]">
                  <div className="text-[#9A5B13] font-semibold">4. Guiding Planet</div>
                  <div className="font-bold text-[#6B2B12] mt-0.5">{result.guidingPlanet}</div>
                </div>
              </div>

              <p className="text-sm text-[#523A2B] leading-relaxed">{result.selectionRule}</p>

              <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-2 text-sm">
                <div>
                  <strong className="text-[#6B2B12]">Spiritual Quality:</strong>{' '}
                  <span className="text-[#523A2B]">{result.deityProfile.spiritualQuality}</span>
                </div>
                <div>
                  <strong className="text-[#6B2B12]">Contemplative Mantra:</strong>{' '}
                  <span className="font-semibold text-[#9A5B13]">{result.deityProfile.mantra}</span>
                </div>
                <div>
                  <strong className="text-[#6B2B12]">Daily Reflection:</strong>{' '}
                  <span className="text-[#523A2B]">{result.deityProfile.practiceNote}</span>
                </div>
              </div>

              <p className="text-xs text-[#6B5748]">{result.traditionNote}</p>
            </div>

            <div className="lg:col-span-5 space-y-3 text-center">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#6B2B12]">D9 Navamsa Chart</span>
                <ChartStyleSwitch style={chartStyle} onChange={setChartStyle} />
              </div>
              <KundliChartSvg chart={result.d9Chart as DivisionalChartEntry} style={chartStyle} />
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 19. TRANSIT CHART (GOCHAR) CALCULATOR
  if (slug === 'transit-chart-calculator') {
    return {
      formSlot: (
        <VedicBirthInputForm
          submitLabel="Calculate Transit Chart"
          loading={loading}
          errorMessage={error}
          onInputChange={() => setResult(null)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
          extraFieldsSlot={
            <div className="max-w-xs space-y-1.5 pt-1">
              <label htmlFor="transit-date-input" className="block text-xs font-semibold text-[#5A2D18]">
                Transit (Gochar) Date
              </label>
              <input
                id="transit-date-input"
                type="date"
                value={transitDate}
                onChange={e => {
                  setTransitDate(e.target.value);
                  setResult(null);
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm font-mono tabular-nums text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />
            </div>
          }
          onSubmit={payload =>
            callApi('/api/calculators/transit-chart', { ...payload, transitDate })
          }
        />
      ),
      resultSlot: result ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Gochar Transit Overlay ({result.transitDate})
              </h3>
              <p className="text-xs text-[#6B5748]">
                Natal Lagna: <strong className="text-[#6B2B12]">{result.natalAscendant ?? 'Time Unknown'}</strong> · Natal Moon:{' '}
                <strong className="text-[#6B2B12]">{result.natalMoonSign}</strong> · {result.metadata.ayanamsha}
              </p>
            </div>
            <ChartStyleSwitch style={chartStyle} onChange={setChartStyle} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] text-center space-y-2">
              <div className="text-sm font-bold text-[#6B2B12]">Natal D1 Chart</div>
              <KundliChartSvg chart={result.natalChart as DivisionalChartEntry} style={chartStyle} />
            </div>
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] text-center space-y-2">
              <div className="text-sm font-bold text-[#6B2B12]">Transit (Gochar) Chart · {result.transitDate}</div>
              <KundliChartSvg chart={result.transitChart as DivisionalChartEntry} style={chartStyle} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EED7A1] text-xs text-[#6B5748]">
                  <th className="py-2 pr-2">Planet</th>
                  <th className="py-2 px-2">Natal Position</th>
                  <th className="py-2 px-2">Transit Position</th>
                  <th className="py-2 px-2">From Lagna</th>
                  <th className="py-2 px-2">From Moon</th>
                  <th className="py-2 pl-2">Gochar Tone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E5C2]">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {result.rows.map((row: any) => (
                  <tr key={row.planet}>
                    <td className="py-2.5 pr-2 font-bold text-[#6B2B12]">
                      {row.planet} {row.transitRetrograde && row.planet !== 'Rahu' && row.planet !== 'Ketu' ? '(R)' : ''}
                    </td>
                    <td className="py-2.5 px-2 font-mono tabular-nums text-[#3A281E]">{row.natalSign} {row.natalDegree}</td>
                    <td className="py-2.5 px-2 font-mono tabular-nums font-semibold text-[#85420E]">
                      {row.transitSign} {row.transitDegree}
                    </td>
                    <td className="py-2.5 px-2 font-mono tabular-nums text-[#3A281E]">
                      {row.houseFromNatalLagna ? `H${row.houseFromNatalLagna}` : '—'}
                    </td>
                    <td className="py-2.5 px-2 font-mono tabular-nums font-bold text-[#6B2B12]">
                      H{row.houseFromNatalMoon}
                    </td>
                    <td className="py-2.5 pl-2 text-xs text-[#523A2B]">
                      <strong className="text-[#6B2B12]">{row.gocharTone}:</strong> {row.gocharNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : undefined,
    };
  }

  return null;
}
