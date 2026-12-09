# About — Mihal Dimo

Markdown mirror of https://mhdimo.github.io/about/ — the HTML page is canonical.

I work on LLM inference systems and embedded firmware — currently contributing to the vLLM project, previously at Amazon and KBDfans. I am based in Italy.

## Current work

Since July 2026 I have been an open-source contributor to the vLLM project, with 30+ merged PRs in the vLLM Metal backend covering speculative decoding, paged KV-cache management, sampling, and memory management for Apple Silicon inference. I implemented DSpark — DeepSeek's speculative decoding method — for the Metal backend: scheduler-owned paged KV, Markov drafting, and prefix caching. Optimizing it, by eliminating redundant KV re-ingestion and chunking cold draft-KV ingestion, reduced 8K first-propose latency by 31× (3.47 s to 112 ms), end-to-end latency by 2.1× (64.0 to 30.8 ms per token), steady-state KV ingestion by 50%, and DSpark draft-weight memory by 48% (4.42 to 2.29 GiB). I also extended the paged KV-cache infrastructure with configurable memory usage reporting for long-context inference.

## Experience highlights

I completed a software development engineer internship at Amazon Music in Berlin (January–July 2026), where I built a full-stack embedding search platform over 50 million embeddings with PCA/UMAP visualization and sub-5 ms K-Nearest-Neighbours queries, designed and deployed a two-stage weekly embedding ingestion and indexing pipeline (Parquet hydration to S3, then AWS ECS ingestion into OpenSearch) with a FastAPI backend and CloudWatch monitoring, and automated the model evaluation pipelines that compute Recall, NDCG, Precision, and triplet accuracy — reducing evaluation turnaround from 3 days to overnight. Before that, from March 2024 to December 2025, I led firmware and hardware development for the Zellia Hall Effect keyboard project at KBDfans as a partner and firmware lead: a distributed embedded system across five AT32 MCUs with PCBs designed in KiCad 8.0, achieving 0.28 ms input latency at a 106 kHz scan rate through parallelized signal acquisition with a custom 7.5 Mbps UART protocol, offloading ADC normalization and calibration to the slave MCUs to cut master-MCU CPU load by 90%, and building a cross-platform configuration tool in SvelteKit and TypeScript with 8+ configurable profiles.

## Education

I hold a Bachelor's of Science in Computer Science from the University of Catania, Italy (Sep 2021 – Jun 2027, expected), with coursework in algorithms and data structures, natural language processing, and embedded systems. I spent a semester as an Erasmus+ exchange student at Brandenburg Technical University in Cottbus, Germany (February–September 2024), studying applied linear algebra for AI, calculus, and software security.

## Skills

Languages: C, C++ (C++20), Rust, Python, TypeScript, Java, SQL. ML systems: vLLM, CUDA, CUDA Graphs, Nsight Compute/Systems, MLX with custom Metal kernels, PyTorch, Metal/MPS backends, speculative decoding, quantization, KV-cache optimization, embeddings, recommender systems, DQN. LLM tooling: MCP, multi-provider LLM APIs, AI-SDK, Claude Code. Systems and data: Linux, Docker, CMake, Git, AWS (S3, ECS, CloudWatch, CodePipeline), REST APIs, Kafka, PySpark, OpenSearch, Parquet, Pandas, NumPy. Embedded and web: ARM Cortex-M, DMA, SPI/UART, KiCad, USB/WebUSB, DWT profiling, FastAPI, Node.js, SvelteKit, React.
