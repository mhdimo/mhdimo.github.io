import React from "react";
import Masthead from "./components/Masthead";
import ExperienceList from "./components/ExperienceList";
import GithubProjects from "./components/GithubProjects";
import Skills from "./components/Skills";
import { EDUCATION_DATA, WORK_DATA, SOCIAL_LINKS } from "./constants";

/** Plain sentence-case section heading with an underline, academic style. */
const SectionHeading: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h2 className="text-xl md:text-[22px] font-semibold leading-snug tracking-[-0.015em] border-b border-line pb-2.5 mb-5 md:mb-6">
    {children}
  </h2>
);

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-ground text-fg transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-6 md:px-8 pt-8 md:pt-12 pb-12">
        <Masthead />

        {/* Introduction: a lead line plus short paragraphs, kept scannable. */}
        <div className="mt-8 md:mt-10 max-w-3xl space-y-4 text-[15px] leading-[1.7] text-muted">
          <p className="text-base text-foreground">
            Hi! I'm Mihal, a student at the University of Catania (graduating
            June 2027), advised by{" "}
            <a
              href="https://web.dmi.unict.it/corsi/lm-18/docenti/uid.ZFBadEZlOHg0eVNnKzZzcnk2ZkNwSnJLam1SM2RrQS92R3NybUlHZUpUVT0="
              className="underline underline-offset-4 hover:opacity-80 transition-opacity"
            >
              Prof. Misael Mongiovì
            </a>
            , and formerly an ML intern on the Amazon Music ML team.
          </p>

          <p>
            Previously at Amazon, I worked on ML infrastructure, building a KNN
            search and Embedding model visualization platform over 50M
            embeddings, while automating weekly AWS indexing and model
            evaluation pipelines that cut turnaround from 3 days to overnight.
          </p>

          <p>
            My thesis focuses on constrained decoding–diagnosing why
            grammatically valid LLM outputs still fail semantically. More
            broadly, I'm interested in GPU kernels, quantization, and efficient,
            scalable inference in distributed systems.
          </p>

          <p>
            Outside of school, I contribute to{" "}
            <a
              href="https://github.com/vllm-project/vllm-metal"
              className="underline underline-offset-4 hover:opacity-80 transition-opacity"
            >
              vLLM Metal
            </a>
            , focusing on speculative decoding, prefill performance, KV cache,
            and memory management.
          </p>
        </div>

        {/* Job-search banner, in the warm-callout idiom */}
        <div className="mt-6 max-w-3xl">
          <div className="rounded-r-lg border border-l-[3px] border-[#f4dec3] border-l-[#e07a22] bg-[#fff6eb] px-4 py-3 text-[14.5px] leading-[1.7] text-[#7c3f0a] dark:border-[#4a3320] dark:border-l-[#e08a4a] dark:bg-[#24170c] dark:text-[#f5d7b8]">
            <p className="font-semibold">
              I'm actively looking for full-time new grad roles in EMEA starting
              summer 2027 as a systems/software engineer.
            </p>
          </div>
          <p className="mt-3 flex items-center gap-2 font-mono text-[12px] text-muted">
            <svg
              className="h-3.5 w-3.5 shrink-0 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
            </svg>
            <a
              href={SOCIAL_LINKS.email}
              className="border-b border-dashed border-line pb-0.5 hover:border-fg hover:text-fg transition-colors"
            >
              mihal@kakao.com
            </a>
          </p>
        </div>

        <main className="mt-10 md:mt-12 space-y-10 md:space-y-12">
          {/* Experience */}
          <section id="work">
            <SectionHeading>Experience</SectionHeading>
            <ExperienceList items={WORK_DATA} />
          </section>

          {/* Education */}
          <section id="school">
            <SectionHeading>Education</SectionHeading>
            <ExperienceList items={EDUCATION_DATA} />
          </section>

          {/* Skills */}
          <section>
            <SectionHeading>Skills</SectionHeading>
            <Skills />
          </section>

          {/* Selected Work */}
          <section id="projects">
            <SectionHeading>Selected Work</SectionHeading>
            <GithubProjects />
          </section>

          {/* Footer */}
          <footer className="pt-6 border-t border-line flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 font-mono text-[10px] uppercase tracking-[0.26em] text-muted">
            <p className="whitespace-nowrap">© 2026 Mihal Dimo</p>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <a href="/blog/" className="hover:text-fg transition-colors">
                Blog
              </a>
              <a href="/about/" className="hover:text-fg transition-colors">
                About
              </a>
              <a href="/contact/" className="hover:text-fg transition-colors">
                Contact
              </a>
              <a href="/privacy/" className="hover:text-fg transition-colors">
                Privacy
              </a>
              <a
                href={SOCIAL_LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-fg transition-colors"
              >
                GitHub
              </a>
              <a
                href={SOCIAL_LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-fg transition-colors"
              >
                LinkedIn
              </a>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default App;
