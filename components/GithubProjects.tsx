import React, { useState, useEffect } from "react";
import { GithubRepo } from "../types";
import { FEATURED_REPOS, REPO_FALLBACKS } from "../constants";

const GithubProjects: React.FC = () => {
  // Start from static fallback data so the cards are present in the
  // server-rendered HTML (and visible before the GitHub API responds).
  const [repos, setRepos] = useState<GithubRepo[]>(REPO_FALLBACKS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        // Fetch specific repos from FEATURED_REPOS list (owner/repo)
        const repoPromises = FEATURED_REPOS.map((fullName) =>
          fetch(`https://api.github.com/repos/${fullName}`),
        );
        const responses = await Promise.all(repoPromises);
        const data = await Promise.all(
          responses.map(async (res, idx) => {
            if (!res.ok) {
              console.warn(`Failed to fetch repo: ${FEATURED_REPOS[idx]}`);
              return null;
            }
            return res.json();
          }),
        );
        const live = data.filter((repo): repo is GithubRepo => repo !== null);
        if (live.length > 0) {
          // Merge live results over the fallbacks by repo name, then restore
          // the curated FEATURED_REPOS order so a partial API failure never
          // drops or reorders cards.
          setRepos((prev) => {
            const byName = new Map(
              [...prev, ...live].map((repo) => [repo.name, repo]),
            );
            return FEATURED_REPOS.map((fullName) =>
              byName.get(fullName.split("/")[1]),
            ).filter((repo): repo is GithubRepo => repo !== undefined);
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchRepos();
  }, []);

  // Only show loading/error states when there is no static fallback content.
  if (loading && repos.length === 0)
    return (
      <p className="py-8 animate-pulse font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
        Loading repositories…
      </p>
    );

  if (error && repos.length === 0)
    return (
      <p className="py-8 text-accent font-mono text-[11px] uppercase tracking-[0.25em]">
        Error: {error}
      </p>
    );

  // House style avoids em dashes; repo descriptions arrive with them.
  const tidy = (text: string) => text.replace(/\s*—\s*/g, ", ");

  return (
    <div className="border-t border-line">
      {repos.map((repo) => (
        <a
          key={repo.id}
          href={repo.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="group block border-b border-line py-3.5 md:py-4"
        >
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h3 className="font-mono font-bold tracking-tight text-[15px] md:text-base underline decoration-line underline-offset-4 group-hover:decoration-fg transition-colors">
              {repo.name}
            </h3>
            <p className="ml-auto font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              {repo.language}
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              ★ {repo.stargazers_count}
            </p>
          </div>
          <p className="mt-1.5 text-[14.5px] leading-[1.65] opacity-70 group-hover:opacity-90 transition-opacity line-clamp-3">
            {tidy(repo.description || "System architecture repository.")}
          </p>
        </a>
      ))}
    </div>
  );
};

export default GithubProjects;
