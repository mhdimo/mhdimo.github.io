import React from "react";
import { ExperienceItem } from "../types";

const ExperienceList: React.FC<{ items: ExperienceItem[] }> = ({ items }) => {
  return (
    <div className="space-y-8 md:space-y-9">
      {items.map((item, idx) => (
        <article key={idx}>
          <div className="flex items-start gap-4">
            {item.logo && (
              <div
                className={`h-9 w-9 shrink-0 overflow-hidden rounded-[3px] border border-line ${item.logoTile === "black" ? "bg-black" : "bg-white"}`}
              >
                <img
                  src={item.logo}
                  alt={`${item.organization} logo`}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              {/* Row 1: organization left, period · location right — always. */}
              <div className="flex flex-wrap items-baseline gap-x-8 gap-y-1">
                <h3 className="font-mono font-bold uppercase tracking-tight text-[15px] md:text-base leading-tight min-w-0">
                  {item.organization}
                </h3>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted sm:text-right sm:ml-auto">
                  <span className="whitespace-nowrap">{item.period}</span>{" "}
                  <span className="whitespace-nowrap">
                    <span aria-hidden="true">·</span> {item.location}
                  </span>
                </p>
              </div>
              {/* Row 2: role, always on its own line. */}
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent mt-1.5">
                {item.position}
              </p>
            </div>
          </div>
          {(() => {
            const lines = item.description
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean);
            // Multi-line entries are achievement lists; single-line ones
            // (Education coursework) read better as a plain sentence.
            return lines.length > 1 ? (
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[14.5px] leading-[1.65] opacity-80 marker:text-muted">
                {lines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2.5 text-[14.5px] leading-[1.65] opacity-80">
                {lines[0]}
              </p>
            );
          })()}
        </article>
      ))}
    </div>
  );
};

export default ExperienceList;
