# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-07-15

### Added
- Advanced filters (`category`, `minPrice`, `maxPrice`) to `/products/search` endpoint.
- Sorting features supporting fields (`name`, `price`, `stock`, `createdAt`) and order (`asc`, `desc`).
- Pagination functionality with `limit` and `offset`.
- Robust request validation throwing clean HTTP 400 Bad Request error lists for invalid query parameters.
- Unit & integration tests targeting filters, sorting, pagination, and invalid inputs.

---

## [1.1.0] - 2026-07-15

### Added
- Basic `/products/search` endpoint supporting keyword lookup (`q` parameter).
- Keyword string matching across name, description, SKU, and category.
- Basic test suite for search criteria verification.

---

## [1.0.0] - 2026-07-15

### Added
- SQLite Product model integration with Prisma ORM.
- GET `/products` endpoint to list all items.
- POST `/products` endpoint to create a new product.
- GET `/health` status monitoring endpoint.
- Multi-stage, alpine-based `Dockerfile`.
- Kubernetes manifests for local/Minikube cluster deployment.
- GitHub Actions CI/CD workflow configuration.
