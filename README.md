# Product Catalogue Microservice - DevOps Implementation

A containerized, versioned, and scalable REST API for managing a product catalogue. This repository contains the source code, Docker configs, Kubernetes manifests, and automated CI/CD configurations.

---

## 🛠️ Technology Stack
- **Runtime**: Node.js (v20)
- **Language**: TypeScript
- **Framework**: Express.js (v5)
- **Database**: SQLite (local, file-based)
- **ORM**: Prisma (type-safe schemas)
- **Testing**: Jest & Supertest
- **DevOps**: Docker, Kubernetes, NGINX Ingress, GitHub Actions

---

## 🚀 Getting Started (Local Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Database Schema
Verify that Prisma generates the SQLite database model:
```bash
npm run db:push
```

### 3. Start the Server
- **Development Mode** (auto hot-reloading):
  ```bash
  npm run dev
  ```
  The server starts at `http://localhost:3000`.

- **Production Mode**:
  ```bash
  npm run build
  ```

---

## 📦 Containerization (Docker)

To build the production-ready Docker image:
```bash
docker build -t product-catalog:latest .
```

To run the container locally:
```bash
docker run -d -p 3000:3000 --name product-catalog-service product-catalog:latest
```

---

## ☸️ Scalable Kubernetes Deployment

### 1. Deploy Manifests
Deploy the isolated namespace environments, deployments, services, HPAs, and ingress configurations:
```bash
# Deploy Version 1.0.0
kubectl apply -f k8s/v1-k8s.yaml

# Deploy Version 1.1.0
kubectl apply -f k8s/v1.1-k8s.yaml

# Deploy Version 2.0.0
kubectl apply -f k8s/v2-k8s.yaml

# Deploy Ingress Router
kubectl apply -f k8s/ingress.yaml
```

### 2. Verify Deployments
```bash
# Check Pods across namespaces
kubectl get pods --all-namespaces

# Check services
kubectl get svc --all-namespaces

# Check HPA scaling limits
kubectl get hpa --all-namespaces

# Check Ingress rules
kubectl get ingress -n ns-v2
```

---

## 🧪 Integration & Unit Tests

Run the test suite containing endpoint verifications, sorting, pagination, and validation error checks:
```bash
npm run test
```

---

## 🔀 Versioning & Git Tags

This project uses Git branches and tags for release management:
- **v1.0.0** (base API & endpoints) -> Tag `v1.0.0` on branch `v1.0`
- **v1.1.0** (keyword search support) -> Tag `v1.1.0` on branch `v1.1`
- **v2.0.0** (advanced filters, paging, validation errors) -> Tag `v2.0.0` on branch `v2.0`
