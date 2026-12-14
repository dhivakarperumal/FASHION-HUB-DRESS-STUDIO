import React from "react";
import { FiChevronRight } from "react-icons/fi";

export default function StatCardGrid({
  cards = [],
  gridClassName = "grid grid-cols-1 gap-4 md:grid-cols-3",
}) {
  return (
    <div className={gridClassName}>
      {cards.map((card) => {
        const CardWrapper = card.onAction ? "button" : "div";
        return (
          <CardWrapper
            key={card.id || card.label}
            type={card.onAction ? "button" : undefined}
            onClick={card.onAction}
            style={card.cardStyle}
            className={`group relative flex min-h-[144px] w-full flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left text-white shadow-md transition-all duration-200 ${
              card.onAction ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  style={card.iconStyle}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg shadow-sm"
                >
                  {card.icon}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/80">
                    {card.label}
                  </p>
                  {card.sub && (
                    <p className="mt-0.5 truncate text-[11px] font-medium text-white/60">
                      {card.sub}
                    </p>
                  )}
                </div>
              </div>
              {card.onAction && (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition group-hover:bg-white/20">
                  <FiChevronRight size={15} />
                </span>
              )}
            </div>

            <div className="mt-4 flex items-end justify-between gap-3">
              <p className="text-3xl font-black leading-none tracking-tight text-white tabular-nums">
                {card.value}
              </p>
              {card.trend && (
                <span
                  style={{ color: card.trendColor || "#A7F3D0" }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 text-[10px] font-bold"
                >
                  <span
                    style={{ backgroundColor: card.trendColor || "#A7F3D0" }}
                    className={`h-1.5 w-1.5 rounded-full ${card.pulse ? "animate-pulse" : ""}`}
                  />
                  {card.trend}
                </span>
              )}
            </div>
          </CardWrapper>
        );
      })}
    </div>
  );
}
