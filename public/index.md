# Mihal Dimo — Software Engineer

Hi! I'm Mihal, a student at the University of Catania (graduating June 2027), advised by [Prof. Misael Mongiovì](https://web.dmi.unict.it/corsi/lm-18/docenti/uid.ZFBadEZlOHg0eVNnKzZzcnk2ZkNwSnJLam1SM2RrQS92R3NybUlHZUpUVT0=), and formerly an ML intern on the Amazon Music ML team.

Previously at Amazon, I worked on ML infrastructure, building a KNN search and Embedding model visualization platform over 50M embeddings, while automating weekly AWS indexing and model evaluation pipelines that cut turnaround from 3 days to overnight.

My thesis focuses on constrained decoding–diagnosing why grammatically valid LLM outputs still fail semantically. More broadly, I'm interested in GPU kernels, quantization, and efficient, scalable inference in distributed systems.

Outside of school, I contribute to [vLLM Metal](https://github.com/vllm-project/vllm-metal), focusing on speculative decoding, prefill performance, KV cache, and memory management.

> **I'm actively looking for full-time new grad roles in EMEA starting summer 2027 as a systems/software engineer.**
>
> [mihal@kakao.com](mailto:mihal@kakao.com)

Markdown mirror of https://mhdimo.github.io/ — the HTML page is canonical. Agent guide: [/llms.txt](https://mhdimo.github.io/llms.txt).

- Email: mihal@kakao.com (email only; no phone number is published)
- Blog / Writing: https://mhdimo.github.io/blog/
- GitHub: https://github.com/mhdimo
- LinkedIn: https://linkedin.com/in/mihaldimo/
- X: https://x.com/mihaldimo
- Resume (PDF): https://mhdimo.github.io/Resume.pdf

## Experience

### vLLM Project — Open Source Contributor (Jul 2026 - Present, Open Source)

- Contributed 30+ merged PRs to vLLM's Apple Silicon (Metal) backend, spanning speculative decoding, KV cache, sampling, and memory management.
- Implemented DSpark speculative decoding for Metal, including paged KV caching, Markov drafting, and prefix caching.
- Reduced first-proposal latency by 31× (3.47 s to 112 ms) and end-to-end inference latency by 2.1× (64.0 to 30.8 ms/token) at 8K context.
- Reduced KV ingestion overhead by 50% and draft-model memory by 48% (4.42 to 2.29 GiB) through chunked KV ingestion.

### Amazon — Software Development Engineer Intern (Jan 2026 - Jul 2026, Berlin, Germany)

- Built an embedding search and visualization platform over 50M embeddings, delivering sub-5 ms KNN queries and PCA/UMAP visualizations.
- Automated model evaluation pipelines for Recall, NDCG, Precision, and triplet accuracy, reducing evaluation turnaround from 3 days to overnight.
- Designed and deployed weekly embedding ingestion and indexing pipelines using AWS S3, ECS, and OpenSearch, with FastAPI and CloudWatch.

### KBDfans (Partner) — Firmware Lead & Embedded Software Engineer (Mar 2024 - Dec 2025, Changzhou, Jiangsu, China)

- Led a team of 5 engineers building firmware and hardware for a distributed Hall Effect keyboard using 5 AT32 MCUs, with PCBs designed in KiCad.
- Achieved 0.28 ms input latency at 106 kHz scan rate through parallelized signal acquisition and a custom 7.5 Mbps UART protocol.
- Reduced master-MCU CPU load by 90% by offloading ADC normalization and calibration to slave MCUs.

## Education

### Bachelor's of Science in Computer Science — University of Catania (Sep 2021 - Jun 2027 (Expected), Catania, Italy)

Coursework: Algorithms & Data Structures, Natural Language Processing, Embedded Systems.

### Bachelor's of Science in Computer Science — Erasmus+ Exchange — Brandenburg Technical University (Feb 2024 - Sep 2024, Cottbus, Germany)

Coursework: Applied Linear Algebra for AI, Calculus, Software Security.

## Technical Skills

- Languages: C++ (C++20), C, Python, Rust, TypeScript
- GPU & ML Systems: CUDA, CUDA Graphs, Nsight Compute/Systems, PyTorch, vLLM, Metal
- Systems & Cloud: Linux, Docker, CMake, Git, AWS (S3, ECS, CloudWatch, CodePipeline), OpenSearch, FastAPI
- Embedded & Hardware: ARM Cortex-M, DMA, SPI/UART, USB, KiCad, DWT

## Projects (featured repositories)

- [vllm-metal](https://github.com/vllm-project/vllm-metal): Hardware plugin for vLLM on Apple Silicon, speculative decoding with scheduler-managed KV prefix reuse: 31× faster 8K first-propose latency, 2.1× end-to-end, 50% less KV ingest. (Python)
- [ai-sdk-cpp](https://github.com/mhdimo/ai-sdk-cpp): C++20 LLM orchestration framework using coroutines and Boost.Asio, high-concurrency agent workflows with a C ABI FFI for Python, Node.js, Rust, and Go. (C++)
- [inference-engine](https://github.com/mhdimo/inference-engine): From-scratch C++20 LLM inference engine for Apple Silicon. Tensor runtime, compute graphs with lifetime-based memory planning, GGUF loading, tokenization, KV caching, sampling, and CPU/Metal backends. Implements 13 custom Metal compute kernels with zero-copy unified-memory execution: tiled and quantized GEMM, RoPE, GQA attention, RMSNorm, and SwiGLU, enabling end-to-end inference of Qwen2.5 and SmolLM2. (C++)
- [qwen38-h100-lab](https://github.com/mhdimo/qwen38-h100-lab): Single-H100 study of Qwen3.8-27B-FP8 inference. An SM90 CUDA kernel fusing SiLU, gating, and per-group FP8 E4M3 quantization with warp-shuffle-only reductions and no block barriers, verified byte-exact against vLLM's kernel across 168 reference comparisons (edge tiles, both scale layouts) and validated with CUDA graph replay over changing inputs. Targeting the kernel at 14.5% of prefill GPU time reached 2.26× kernel speedup at the 16K-row shape and +5.90% prefill / +3.65% mixed full-model throughput vs. tuned vLLM. (Python)
- [Zellia80-HE](https://github.com/mhdimo/Zellia80-HE): Firmware for the Zellia Hall Effect keyboard project at KBDfans, firmware lead on the five-AT32-MCU distributed system with parallel ADCs at a 106 kHz scan rate. (C)
