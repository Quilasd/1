"use client";

interface StatDisplayProps {
  icon: string;
  label: string;
  value: number | string;
  bonus?: number;
  color?: string;
}

export function StatDisplay({ icon, label, value, bonus, color = "text-gray-300" }: StatDisplayProps) {
  return (
    <div className="flex items-center justify-between py-2 px-3 bg-gray-800/50 rounded-lg">
      <div className="flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        <span className="text-gray-400 text-sm">{label}</span>
      </div>
      <div className={`font-semibold ${color}`}>
        {value}
        {bonus !== undefined && bonus !== 0 && (
          <span className={bonus > 0 ? "text-green-400 ml-1" : "text-red-400 ml-1"}>
            {bonus > 0 ? `+${bonus}` : bonus}
          </span>
        )}
      </div>
    </div>
  );
}

interface StatGridProps {
  stats: {
    icon: string;
    label: string;
    value: number | string;
    bonus?: number;
    color?: string;
  }[];
}

export function StatGrid({ stats }: StatGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {stats.map((stat, index) => (
        <StatDisplay key={index} {...stat} />
      ))}
    </div>
  );
}
