import React from "react";
import { SKILLS_DATA } from "../constants";

/** Skills as keyword lines — the academic "research interests" idiom. */
const Skills: React.FC = () => {
  return (
    <div className="border-t border-line">
      {SKILLS_DATA.map((group, i) => (
        <div
          key={i}
          className="flex flex-col sm:flex-row gap-1 sm:gap-8 border-b border-line py-2.5"
        >
          <h3 className="sm:w-44 shrink-0 font-mono text-[10px] uppercase tracking-[0.24em] text-muted sm:pt-0.5">
            {group.category}
          </h3>
          <p className="text-[14.5px] leading-[1.65] opacity-80">
            {group.items.join(" · ")}
          </p>
        </div>
      ))}
    </div>
  );
};

export default Skills;
