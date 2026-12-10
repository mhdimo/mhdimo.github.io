import React from "react";
import ThemeSwitcher from "./ThemeSwitcher";
import { CONTACT_INFO, PROFILE_IMAGE_URL, SOCIAL_LINKS } from "../constants";

type Badge = {
  label: string;
  href: string;
  path: string;
  className: string;
  external?: boolean;
  download?: boolean;
};

const GITHUB_PATH =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";

const LINKEDIN_PATH =
  "M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z";

const EMAIL_PATH =
  "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z";

const RESUME_PATH =
  "M6 2c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6H6zm7 1.5L18.5 9H13V3.5zM8 13h8v1.5H8V13zm0 3.5h8V18H8v-1.5z";

const BADGES: Badge[] = [
  {
    label: "GitHub",
    href: SOCIAL_LINKS.github,
    path: GITHUB_PATH,
    className:
      "bg-[#f1f1f1] text-[#181717] dark:bg-[#1b1b1b] dark:text-[#f5f5f5]",
    external: true,
  },
  {
    label: "LinkedIn",
    href: SOCIAL_LINKS.linkedin,
    path: LINKEDIN_PATH,
    className:
      "bg-[#e8f1fb] text-[#0a5cad] dark:bg-[#0f2a40] dark:text-[#8ec9f5]",
    external: true,
  },
  {
    label: "Email",
    href: SOCIAL_LINKS.email,
    path: EMAIL_PATH,
    className:
      "bg-[#f1f1f1] text-[#333333] dark:bg-[#1b1b1b] dark:text-[#f5f5f5]",
  },
  {
    label: "Resume",
    href: "/Resume.pdf",
    path: RESUME_PATH,
    className:
      "bg-[#fcefee] text-[#b42318] dark:bg-[#2b1614] dark:text-[#ff9a8c]",
    download: true,
  },
];

const SECTION_LINKS = [
  { label: "Experience", href: "#work" },
  { label: "Selected Work", href: "#projects" },
  { label: "Blog", href: "/blog/" },
];

/** Academic-style masthead: utility row, name, tagline, portrait, badges. */
const Masthead: React.FC = () => {
  return (
    <header className="rise">
      {/* Utility row: anchors and theme, the page's only navigation. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-5 border-b border-line text-[13px] text-muted">
        <span className="text-fg">Mihal Dimo</span>
        <nav
          aria-label="Page navigation"
          className="flex flex-wrap items-baseline gap-x-5 gap-y-2"
        >
          {SECTION_LINKS.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="hover:text-fg transition-colors"
            >
              {label}
            </a>
          ))}
          <ThemeSwitcher />
        </nav>
      </div>

      {/* Identity */}
      <div className="mt-9 md:mt-11 flex items-start justify-between gap-6 sm:gap-10">
        <div className="min-w-0">
          <h1 className="text-4xl sm:text-5xl font-semibold leading-none tracking-[-0.03em]">
            Mihal Dimo
          </h1>
          <p className="mt-4 text-lg sm:text-xl leading-snug text-muted">
            Software engineer working on LLM inference &amp; embedded firmware
          </p>
          <p className="mt-1.5 text-sm">
            vLLM contributor · ex-Amazon · {CONTACT_INFO.location}
          </p>
        </div>

        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-panel sm:h-28 sm:w-28">
          <img
            src={PROFILE_IMAGE_URL}
            alt="Mihal Dimo"
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "https://ui-avatars.com/api/?name=Mihal+Dimo&background=000&color=fff";
            }}
          />
        </div>
      </div>

      {/* Profile badges */}
      <nav
        aria-label="Profiles and contact"
        className="mt-6 flex flex-wrap gap-2"
      >
        {BADGES.map(({ label, href, path, className, external, download }) => (
          <a
            key={label}
            href={href}
            {...(external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            {...(download ? { download: "Resume.pdf" } : {})}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-line px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-all duration-200 hover:-translate-y-0.5 hover:border-current ${className}`}
          >
            <svg
              className="h-3.5 w-3.5 shrink-0 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d={path} />
            </svg>
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
};

export default Masthead;
