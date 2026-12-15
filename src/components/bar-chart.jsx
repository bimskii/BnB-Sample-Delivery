'use client';

// Grafik batang sederhana berbasis CSS (tanpa dependensi tambahan).
export default function BarChart({ data, height = 160 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => {
          const pct = (d.value / max) * 100;
          return (
            <div key={i} className="group flex min-w-[24px] flex-1 flex-col items-center justify-end gap-1" style={{ height: '100%' }}>
              <span className="text-[10px] font-semibold text-gray-500 opacity-0 transition group-hover:opacity-100">
                {d.value}
              </span>
              <div
                className={`w-full max-w-[30px] rounded-t-md transition-colors ${d.value ? 'bg-primary-400 group-hover:bg-primary-500' : 'bg-gray-100'}`}
                style={{ height: `${Math.max(pct, d.value ? 4 : 3)}%` }}
                title={`${d.label}: ${d.value} pengiriman`}
              />
              <span className="text-[10px] text-gray-400">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
