import React, { useEffect, useState } from 'react';
import { BarChart3, Info } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';

export const AstrologerEarningsView: React.FC = () => {
  const [data, setData] = useState<Awaited<ReturnType<typeof astrologerPortalApi.getEarnings>> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await astrologerPortalApi.getEarnings();
        if (active) setData(res);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (isLoading) {
    return (
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
        Loading earnings summary...
      </div>
    );
  }

  const s = data?.summary;

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#85420E]" />
          <span>Earnings &amp; Reports</span>
        </h1>
        <p className="text-xs text-[#6B4A35] mt-1">Computed from your completed MongoDB consultations (85% practitioner / 15% platform split).</p>
      </div>

      <div className="rounded-xl border border-[#DFC48F] bg-[#FFF6DF] px-4 py-3 text-xs text-[#5C3008] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" />
        <span>
          Automated bank payout settlements are not yet connected to a live banking gateway. Totals below reflect authoritative completed consultation fees only.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
          <p className="text-xs text-[#7A5B47]">Gross Consultation Value</p>
          <p className="text-2xl font-bold text-[#5C3008] tabular-nums mt-1">₹{(s?.totalGross || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
          <p className="text-xs text-[#7A5B47]">Platform Commission (15%)</p>
          <p className="text-2xl font-bold text-[#85420E] tabular-nums mt-1">₹{(s?.totalPlatformFee || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
          <p className="text-xs text-[#7A5B47]">Estimated Net Earnings (85%)</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">₹{(s?.totalNetEarnings || 0).toLocaleString('en-IN')}</p>
        </div>
      </div>

      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h2 className="font-serif text-lg font-semibold text-[#5C3008] mb-3">Completed Consultation Ledger</h2>
        {!data?.records.length ? (
          <p className="text-xs text-[#7A5B47] py-6 text-center">No completed consultations recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {data.records.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-[#FAF3E3]/70 border border-[#EFE1C6] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#3D2E1E]">{r.customerName}</p>
                  <p className="text-[#7A5B47] uppercase text-[11px]">{r.type} · {r.date} · {r.durationMinutes} mins</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-bold text-emerald-700">Net ₹{r.netEarning}</p>
                  <p className="text-[10px] text-[#7A5B47]">Gross ₹{r.grossAmount} · Fee ₹{r.platformFee}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
