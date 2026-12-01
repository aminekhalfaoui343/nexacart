# 🛒 NexaCart — Modern Electronics E-Commerce Platform

<p align="center">
  <img src="public/nexacart-frontend.png" alt="NexaCart Application Interface" width="100%" />
</p>

<p align="center">
  <strong>A modern, secure, and scalable e-commerce platform for electronics.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-In%20Development-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" />
  <img src="https://img.shields.io/badge/NestJS-Backend-E0234E?style=for-the-badge&logo=nestjs" />
  <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql" />
</p>

---

## 📖 About NexaCart

**NexaCart** is a full-stack electronics e-commerce platform designed to deliver a seamless online shopping experience through a modern, intuitive, and responsive interface.

The platform allows customers to explore electronic products, manage their shopping carts, place orders, and track their purchases.

Beyond the shopping experience, NexaCart includes an administrative dashboard that provides centralized management of products, inventory, customers, and orders.

The project is developed with a strong focus on **clean architecture, security, scalability, automation, and DevSecOps best practices.**

## ✨ Key Features

### 🛍️ Customer Experience
- 🔍 Browse and explore electronic products.
- 📦 View detailed product information.
- 🛒 Add products to the shopping cart.
- 🔄 Manage cart items and quantities.
- 📋 Place and manage orders.
- 👤 Secure user authentication and account management.

### ⚙️ Administration Dashboard
- 📊 Centralized administration interface.
- 📦 Product and inventory management.
- 👥 Customer management.
- 🧾 Order management.
- 📈 Overview of essential business information.

### 🔐 Security & Engineering
- 🔑 JWT-based authentication.
- 🛡️ Password hashing and secure credential management.
- 🧩 Modular backend architecture.
- 📚 RESTful API documentation with Swagger.
- 🧪 Backend testing and validation.

## 🏗️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | NestJS, Node.js, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, Passport, bcrypt |
| API Documentation | Swagger / OpenAPI |
| Containerization | Docker |
| Infrastructure as Code | Terraform |
| DevSecOps | CI/CD, automated testing, security scanning |

## 🏛️ Architecture

NexaCart follows a modular full-stack architecture that separates the presentation layer, business logic, and data persistence.

```text
              👤 Users / Administrators
                       |
                       ▼
              🌐 Next.js Frontend
                       |
                       ▼
                🔌 REST API
                       |
                       ▼
                ⚙️ NestJS Backend
                       |
          ┌────────────┼────────────┐
          ▼            ▼            ▼
      🔐 Auth       🛍️ Products   📦 Orders
          |            |            |
          └────────────┼────────────┘
                       |
                       ▼
                🗄️ PostgreSQL
                       |
                       ▼
                  Prisma ORM
```

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Docker and Docker Compose
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/aminekhalfaoui343/nexacart.git
cd nexacart
```

**2. Install dependencies**

Install the frontend and backend dependencies in their respective directories.

**3. Configure environment variables**

Create the required `.env` files using the provided environment examples.

**4. Start the database**

```bash
docker compose up -d
```

**5. Run the application**

Start the backend and frontend development servers from their respective directories.

## 🎯 Project Objectives

NexaCart aims to demonstrate the implementation of a modern e-commerce solution while exploring real-world software engineering and infrastructure practices.

Key objectives include:

- 🏗️ Building a maintainable and scalable application architecture.
- 🔐 Integrating security throughout the development lifecycle.
- 🐳 Containerizing application components.
- ☁️ Automating cloud infrastructure provisioning.
- 🔄 Implementing reliable CI/CD workflows.
- 📊 Exploring application monitoring and observability.

## 🗺️ Roadmap

- [x] Full-stack application foundation.
- [x] Customer authentication and authorization.
- [x] Product catalog and shopping cart.
- [x] Order management.
- [x] Administrative dashboard and management APIs.
- [ ] Docker-based application deployment.
- [ ] CI/CD pipeline implementation.
- [ ] Automated security scanning.
- [ ] AWS infrastructure provisioning with Terraform.
- [ ] Monitoring and observability integration.

## 👨‍💻 Author

**Amine Khalfaoui**

Cloud Computing & DevOps Engineering Student

- 💼 [LinkedIn](https://www.linkedin.com/in/khalfaoui-amine-824371385/)
- 🐙 [GitHub](https://github.com/aminekhalfaoui343)

---

<p align="center">
  <strong>⚡ NexaCart — Shopping Smarter. Building Better.</strong>
</p>

<p align="center">
  Made with ❤️ and a passion for Cloud, DevOps & Software Engineering.
</p>