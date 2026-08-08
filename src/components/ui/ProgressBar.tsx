"use client";

interface ProgressBarProps {
  current: number;
  max: number;
  type: "hp" | "mp" | "energy" | "xp";
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

export function ProgressBar({ 
  current, 
  max, 
  type, 
  showLabel = true,
  size = "md" 
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, (current / max) * 100));
  
  const heightClasses = {
    sm: "h-1.5",
    md: "h-2",
    lg: "h-3",
  };
  
  const colorClasses = {
    hp: "bg-gradient-to-r from-red-700 to-red-500",
    mp: "bg-gradient-to-r from-blue-700 to-blue-500",
    energy: "bg-gradient-to-r from-amber-700 to-amber-500",
    xp: "bg-gradient-to-r from-purple-700 to-purple-500",
  };
  
  const icons = {
    hp: "❤️",
    mp: "💙",
    energy: "⚡",
    xp: "✨",
  };
  
  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-1 text-xs">
          <span className="flex items-center gap-1">
            <span>{icons[type]}</span>
            <span className="text-gray-400 uppercase">{type}</span>
          </span>
          <span className="text-gray-300">
            {current.toLocaleString()} / {max.toLocaleString()}
          </span>
        </div>
      )}
      <div className={`w-full bg-gray-800 rounded-full overflow-hidden ${heightClasses[size]}`}>
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClasses[type]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
