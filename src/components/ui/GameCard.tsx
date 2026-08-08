"use client";

import { ReactNode } from "react";

interface GameCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  glow?: boolean;
}

export function GameCard({ children, className = "", onClick, glow = false }: GameCardProps) {
  return (
    <div
      className={`
        bg-gray-900/80 border border-purple-500/20 rounded-xl p-4
        ${glow ? "shadow-lg shadow-purple-500/10" : ""}
        ${onClick ? "cursor-pointer hover:border-purple-500/40 hover:bg-gray-800/80 transition-all" : ""}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

interface GameCardHeaderProps {
  icon?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function GameCardHeader({ icon, title, subtitle, action }: GameCardHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        {icon && <span className="text-2xl">{icon}</span>}
        <div>
          <h3 className="font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
