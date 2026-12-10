import { ExperienceItem, GithubRepo } from "./types";

export const GITHUB_USERNAME = "mhdimo";
export const PROFILE_IMAGE_URL = "https://github.com/mhdimo.png";

export const CONTACT_INFO = {
  email: "mihal@kakao.com",
  location: "Italy",
};

// Featured repositories (full name: owner/repo), in display order.
export const FEATURED_REPOS = [
  "vllm-project/vllm-metal",
  "mhdimo/ai-sdk-cpp",
  "mhdimo/inference-engine",
  "mhdimo/qwen38-h100-lab",
  "mhdimo/Zellia80-HE",
];

// Static fallback data so project cards exist in the server-rendered HTML
// (and survive GitHub API rate limits). The live data replaces this once the
// page loads. Descriptions are drawn from the project's public materials.
export const REPO_FALLBACKS: GithubRepo[] = [
  {
    id: 2,
    name: "vllm-metal",
    description:
      "Hardware plugin for vLLM on Apple Silicon — speculative decoding with scheduler-managed KV prefix reuse: 31× faster 8K first-propose latency, 2.1× end-to-end, 50% less KV ingest.",
    html_url: "https://github.com/vllm-project/vllm-metal",
    stargazers_count: 1823,
    language: "Python",
    updated_at: "",
  },
  {
    id: 0,
    name: "ai-sdk-cpp",
    description:
      "C++20 LLM orchestration framework using coroutines and Boost.Asio — high-concurrency agent workflows with a C ABI FFI for Python, Node.js, Rust, and Go.",
    html_url: `https://github.com/${GITHUB_USERNAME}/ai-sdk-cpp`,
    stargazers_count: 47,
    language: "C++",
    updated_at: "",
  },
  {
    id: 5,
    name: "inference-engine",
    description:
      "From-scratch C++20 LLM inference engine for Apple Silicon — tensor runtime, compute graphs with lifetime-based memory planning, GGUF loading, KV caching, and 13 custom Metal kernels (tiled and quantized GEMM, RoPE, GQA attention, RMSNorm, SwiGLU) for end-to-end Qwen2.5 and SmolLM2.",
    html_url: `https://github.com/${GITHUB_USERNAME}/inference-engine`,
    stargazers_count: 0,
    language: "C++",
    updated_at: "",
  },
  {
    id: 4,
    name: "qwen38-h100-lab",
    description:
      "Single-H100 study of Qwen3.8-27B-FP8 inference — a byte-exact SM90 SiLU-FP8 CUDA kernel fused with gating and per-group E4M3 quantization, verified across 168 reference comparisons: 2.26× kernel speedup at the 16K-row shape, +5.90% prefill and +3.65% mixed throughput vs. tuned vLLM.",
    html_url: `https://github.com/${GITHUB_USERNAME}/qwen38-h100-lab`,
    stargazers_count: 0,
    language: "Python",
    updated_at: "",
  },
  {
    id: 3,
    name: "Zellia80-HE",
    description:
      "Firmware for the Zellia Hall Effect keyboard project at KBDfans — firmware lead on the five-AT32-MCU distributed system with parallel ADCs at a 106 kHz scan rate.",
    html_url: `https://github.com/${GITHUB_USERNAME}/Zellia80-HE`,
    stargazers_count: 24,
    language: "C",
    updated_at: "",
  },
];

export const SOCIAL_LINKS = {
  github: `https://github.com/${GITHUB_USERNAME}`,
  x: "https://x.com/mihaldmo",
  email: `mailto:${CONTACT_INFO.email}`,
  linkedin: "https://linkedin.com/in/mihaldimo/",
};

export const SKILLS_DATA = [
  {
    category: "Languages",
    items: ["C++ (C++20)", "C", "Python", "Rust", "TypeScript"],
  },
  {
    category: "GPU & ML Systems",
    items: [
      "CUDA",
      "CUDA Graphs",
      "Nsight Compute/Systems",
      "PyTorch",
      "vLLM",
      "Metal",
    ],
  },
  {
    category: "Systems & Cloud",
    items: [
      "Linux",
      "Docker",
      "CMake",
      "Git",
      "AWS (S3, ECS, CloudWatch, CodePipeline)",
      "OpenSearch",
      "FastAPI",
    ],
  },
  {
    category: "Embedded & Hardware",
    items: ["ARM Cortex-M", "DMA", "SPI/UART", "USB", "KiCad", "DWT"],
  },
];

export const EDUCATION_DATA: ExperienceItem[] = [
  {
    position: "Bachelor's of Science in Computer Science",
    organization: "University of Catania",
    location: "Catania, Italy",
    period: "Sep 2021 - Jun 2027 (Expected)",
    description:
      "Coursework: Algorithms \& Data Structures, Natural Language Processing, Embedded Systems.",
  },
  {
    position: "Bachelor's of Science in Computer Science, Erasmus+ Exchange",
    organization: "Brandenburg Technical University",
    location: "Cottbus, Germany",
    period: "Feb 2024 - Sep 2024",
    description:
      "Coursework: Applied Linear Algebra for AI, Calculus, Software Security.",
  },
];

export const WORK_DATA: ExperienceItem[] = [
  {
    position: "Open Source Contributor",
    organization: "vLLM Project",
    location: "Open Source",
    period: "Jul 2026 - Present",
    description:
      "Contributed 30+ merged PRs to vLLM's Apple Silicon (Metal) backend, spanning speculative decoding, KV cache, sampling, and memory management.\nImplemented DSpark speculative decoding for Metal, including paged KV caching, Markov drafting, and prefix caching.\nReduced first-proposal latency by 31× (3.47 s to 112 ms) and end-to-end inference latency by 2.1× (64.0 to 30.8 ms/token) at 8K context.\nReduced KV ingestion overhead by 50% and draft-model memory by 48% (4.42 to 2.29 GiB) through chunked KV ingestion.",
    logo: "https://avatars.githubusercontent.com/u/136984999?v=4",
    logoTile: "white",
  },
  {
    position: "Software Development Engineer Intern",
    organization: "Amazon",
    location: "Berlin, Germany",
    period: "Jan 2026 - Jul 2026",
    description:
      "Built an embedding search and visualization platform over 50M embeddings, delivering sub-5 ms KNN queries and PCA/UMAP visualizations.\nAutomated model evaluation pipelines for Recall, NDCG, Precision, and triplet accuracy, reducing evaluation turnaround from 3 days to overnight.\nDesigned and deployed weekly embedding ingestion and indexing pipelines using AWS S3, ECS, and OpenSearch, with FastAPI and CloudWatch.",
    logo: "/images/amazon-logo.jpg",
    logoTile: "white",
  },
  {
    position: "Firmware Lead & Embedded Software Engineer",
    organization: "KBDfans (Partner)",
    location: "Changzhou, Jiangsu, China",
    period: "Mar 2024 - Dec 2025",
    description:
      "Led a team of 5 engineers building firmware and hardware for a distributed Hall Effect keyboard using 5 AT32 MCUs, with PCBs designed in KiCad.\nAchieved 0.28 ms input latency at 106 kHz scan rate through parallelized signal acquisition and a custom 7.5 Mbps UART protocol.\nReduced master-MCU CPU load by 90% by offloading ADC normalization and calibration to slave MCUs.",
    logo: "/images/kbdfans-logo.png",
    logoTile: "black",
  },
];
