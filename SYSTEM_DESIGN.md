# System Design: Product Catalogue Microservice

This document outlines the architectural decisions, design patterns, security controls, and deployment strategies implemented for the Product Catalogue microservice.

---

## 🏛️ Architectural Overview

The system is designed as a lightweight, scalable, and versioned REST API microservice deploying multiple concurrent versions in a Kubernetes cluster.

```mermaid
graph TD
    Client[Client Request] --> Ingress[NGINX Ingress Controller]
    
    Ingress -- Path: /v1/* --> SvcV1[Service: product-catalog-v1-service]
    Ingress -- Path: /v1.1/* --> SvcV11[Service: product-catalog-v1-1-service]
    Ingress -- Path: /v2/* --> SvcV2[Service: product-catalog-v2-service]
    
    SvcV1 --> PodV1[Pods: ns-v1 / product-catalog-v1]
    SvcV11 --> PodV11[Pods: ns-v1-1 / product-catalog-v1-1]
    SvcV2 --> PodV2[Pods: ns-v2 / product-catalog-v2]
    
    subgraph Namespace: ns-v1
        PodV1
        HPA_v1[HPA: CPU > 50%] -.-> PodV1
    end

    subgraph Namespace: ns-v1-1
        PodV11
        HPA_v11[HPA: CPU > 50%] -.-> PodV11
    end

    subgraph Namespace: ns-v2
        PodV2
        HPA_v2[HPA: CPU > 50%] -.-> PodV2
    end
```

---

## 🛠️ Technology Stack & Rationale

1. **Node.js (v20) & TypeScript**: Provides a type-safe, asynchronous environment suitable for handling high I/O workloads with high developer efficiency.
2. **Express.js (v5)**: Minimalist and highly flexible web framework for mapping REST endpoints.
3. **Prisma ORM & SQLite**:
   - **Prisma**: Ensures type safety across database models and builds robust query trees dynamically.
   - **SQLite**: Local, file-based database that keeps the microservice self-contained and minimizes network hops for catalog reads.

---

## 📦 Containerization & Security Controls

The `Dockerfile` is built using Docker best practices:
- **Multi-Stage Build**:
  - **Builder Stage**: Installs all dev dependencies, runs compilation (`tsc`), and compiles Prisma typings.
  - **Runner Stage**: Employs a clean `node:20-alpine` base image and only installs production dependencies. This reduces image size from ~1GB to ~200MB, minimizing the container attack surface.
- **Non-Root Execution**:
  - Container runs under a dedicated, underprivileged user (`appuser`) belonging to group `appgroup`.
  - Directory permissions are restricted, meaning if the process is compromised, the attacker does not have root system privileges on the underlying host.
- **Active Container Healthcheck**:
  - Injected standard `HEALTHCHECK` checking `/health` via `wget` (built-in alpine tool) to prevent container start/run when server is unresponsive.

---

## ☸️ Kubernetes Scalability & Infrastructure

- **Namespace Isolation**:
  - Deploying each version into a separate namespace (`ns-v1`, `ns-v1-1`, `ns-v2`) ensures security boundaries, logical grouping, and prevents resource name conflicts.
- **Resource Constraints (Memory & CPU)**:
  - Pods define exact CPU limits (`200m`) and memory limits (`256Mi`) with requests set to `100m` CPU and `128Mi` Memory. This guarantees fair scheduling on the cluster nodes and prevents noisy neighbor problems.
- **Horizontal Pod Autoscaling (HPA)**:
  - Automates pod replication from a baseline of `2` up to `10` replicas when average CPU utilization across the deployment reaches `50%`.
- **Path-Based Ingress Routing**:
  - The Ingress controller receives all traffic, extracts the path prefix, rewrites it (stripping `/v1`, `/v1.1`, or `/v2`), and routes to the correct internal ClusterIP service.

---

## 🚀 CI/CD Pipeline Flow

1. **Lint & Test**: Jest tests run on pull request or push.
2. **Docker Image Build**: The runner compiles the project and generates the Docker image tagged with semantic versions (e.g. `v1.0.0`, `v1.1.0`, `v2.0.0`).
3. **Docker Push**: Pushes to the Docker Hub registry.
4. **Deploy**: Automatically connects to the cluster and applies namespace configurations, rollouts, and the updated ingress rules.
5. **Post-Deployment Test**: Executes integration health check testing from within the cluster.
