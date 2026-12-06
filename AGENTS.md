# NexaCart — Project Instructions

## Project Overview
NexaCart is an electronics e-commerce platform developed as a university engineering and DevSecOps project.

Preserve existing working functionality. Work incrementally and avoid unnecessary rewrites.

## Architecture

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4

### Backend
- NestJS 12
- TypeScript
- PostgreSQL 17
- Prisma ORM 7
- JWT authentication
- Role-based access control
- Swagger API documentation

### Infrastructure
- PostgreSQL runs using Docker Compose.
- AWS deployment is planned.
- Terraform, Docker, Kubernetes, CI/CD and security scanning are planned DevSecOps components.

## Backend Structure
Backend directory: `backend/`

Existing modules include:
- Auth
- Users
- Products
- Categories
- Cart
- Wishlist
- Orders
- Admin
- Admin Dashboard
- Inventory

Keep the modular monolith architecture. Do not introduce microservices.

## Database Safety
- Prisma schema: `backend/prisma/schema.prisma`
- Prisma configuration: `backend/prisma7.config.ts`
- Prisma version: 7.x
- PostgreSQL version: 17

STRICT RULES:
- Never reset the database.
- Never run destructive migrations without explicit approval.
- Never delete existing records.
- Never reseed without explicit approval. The seed script can overwrite product stock.
- Never edit generated Prisma Client files manually.
- Never expose environment variables or secrets.

## Security
- Authentication uses JWT.
- Roles include ADMIN and CUSTOMER.
- Admin endpoints must remain protected by JwtAuthGuard and RolesGuard.
- Preserve ownership checks on customer resources.
- Validate all inputs.
- Never expose password hashes or sensitive customer information.
- Never store payment card details.

## Coding Conventions
- Use TypeScript.
- Follow existing ESM import conventions, including `.js` suffixes in backend relative imports.
- Reuse existing DTOs, services and guards.
- Keep controllers focused on HTTP handling.
- Keep business logic in services.
- Use Prisma transactions when appropriate.
- Follow existing exception-handling conventions.
- Document endpoints using Swagger decorators.
- Avoid unnecessary dependencies.

## Development Workflow
Before implementing any feature:
1. Inspect the existing implementation.
2. Understand the relevant database models.
3. Identify affected modules and endpoints.
4. Propose a plan.
5. Wait for approval before editing files.

After implementation:
1. Run `cd backend && npm run build`.
2. Run relevant tests.
3. Explain how to verify the feature using Swagger.
4. Report modified files and remaining limitations.

## Git Rules
- Main branch: `main`.
- Never commit automatically.
- Never push automatically.
- Never force-push.
- Never discard user changes.
- Never stage all files blindly.
- Ask before committing or pushing.

## Current Development Checkpoint
Already implemented and tested:
- Storefront frontend
- Authentication and user profile APIs
- Products and categories APIs
- Cart and wishlist APIs
- Orders and customer order history
- Admin product management
- Admin category management
- Admin order management
- Admin customer management
- Admin inventory management
- Admin dashboard overview
- Admin dashboard sales analytics
- Admin dashboard recent orders

### Next planned features
1. `GET /admin/dashboard/top-products`
2. `GET /admin/dashboard/order-stats`

Do not assume these features are implemented. Inspect the repository first.

## Working Style
- Work incrementally.
- Do not rewrite the entire application.
- Do not refactor unrelated modules.
- Explain what will change and why.
- Prefer small, reviewable changes.
- Never claim a feature or test works without verification.