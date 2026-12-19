# 🛠️ Maruthi Toolings — Precision Plastic Injection Mould Manufacturer

> **Official Web Platform for Maruthi Toolings** — An industrial-grade, full-stack web application designed for a premier manufacturer of precision plastic injection moulds and high-precision machined components based in Hyderabad, India.
> The main motivation to build this website is to Showcase their products and their services.

Click [here](https://maruthitoolings.in/) to view the deployed website.

## Redesign v4 (branch `redesign-v4`)

This branch carries the approved v4 redesign: a laptop-first cinematic site
with a scroll-driven 3D mould build (Three.js + GSAP), the real 16-mould
portfolio with filters, and WebP imagery. The frontend is a static page
built by Vite (`frontend/index.html` + `frontend/public/assets`); the
Express backend serves it and the `/api` routes on the same origin.

Phase-0 security fixes on this branch:

- Admin endpoints (`GET /api/inquiry`, `GET /api/applications`, resume
  download, career create/delete) require `Authorization: Bearer
  <ADMIN_API_TOKEN>` and fail closed when the token is unset.
- CORS is restricted to the site's own origins (`ALLOWED_ORIGINS` override).
- Public form endpoints are rate-limited, validated (email format, file
  type/size), honeypot-protected, and fail loudly — no silent fallbacks.
- The browser-side Web3Forms integration was removed; forms post to this
  backend only. **The previously exposed Web3Forms key must still be
  rotated in the Web3Forms dashboard** (it remains in git history).
- `/api/health` reports database connectivity honestly.

Deploying this branch requires setting `ADMIN_API_TOKEN` (and `MONGO_URI`)
in the host environment. The live `main` site is untouched until this
branch is merged and deployed deliberately.

## Email alerts for form submissions (branch `rfq-email-alerts`)

Form submissions are saved to MongoDB; this branch adds an email alert so
the company inbox is notified the moment an inquiry or job application
arrives (`backend/src/mail.ts`, wired into both create handlers). The
alert's Reply-To is the customer/candidate, so replying answers them
directly. Drawing/resume files stay in the database record (the alert
names the file and record ID).

To switch alerts on, set in the host environment (see `.env.example`):
`SMTP_USER` + `SMTP_PASS` (for Gmail: an App Password, which needs
2-Step Verification on that account), optionally `SMTP_HOST`/`SMTP_PORT`
(default `smtp.gmail.com:465`) and `ALERT_EMAIL_TO` (default
`infomaruthitooling@gmail.com`). Alerts fail open: if SMTP is missing or
sending fails, submissions still save and the visitor still sees success.

## Tech Stack
```bash
Static HTML/CSS/JS + Three.js/GSAP (Vite build)
Node.js
Express.js
MongoDB
```

---

## 🌟 Overview

**Maruthi Toolings** is a modern, high-performance web platform built to showcase precision tooling capabilities, product engineering, CNC/EDM machining services, and custom mould manufacturing solutions. 

The website delivers a high-tech UI/UX tailored for B2B clients, featuring interactive product galleries, an AI-powered customer assistant, job application portal, and real-time Request for Quote (RFQ) inquiry handling with backend database integration.

---

## ✨ Key Features

- ⚙️ **Interactive Product Showcase**: Detailed catalog covering Injection Moulds, Blow Moulds, Compression Moulds, Hot Runner Systems, and Precision Machined Parts with interactive slideshows, category filtering, and high-resolution lightboxes.
- 📐 **Comprehensive Services Hub**: Visual breakdown of core manufacturing solutions — CAD/CAM 3D Design (UG NX/Creo), High-Speed CNC Milling, Wire-Cut EDM & ZNC Sparking, Precision Grinding, and CMM Inspection.
- 🤖 **Interactive AI Assistant / Chatbot**: Integrated customer support bot providing automated instant responses to inquiries, product details, service capabilities, and interactive audio feedback.
- 💼 **Career Portal & Online Applications**: Live job listings for Tool Designers, CNC Operators, VMC Programmers, and Quality Engineers, featuring modal application forms and database tracking.
- 📩 **RFQ & Contact Inquiry Engine**: Direct client quote request system saving submission data securely to MongoDB Atlas with email integration capabilities.
- 📥 **Admin Management Inbox**: Embedded admin inbox modal for viewing, filtering, and managing incoming customer inquiries and candidate job applications.
- 🎨 **Modern Futuristic UI/UX**: Dark-mode industrial aesthetic, responsive layouts, glassmorphism elements, micro-animations, and optimized performance.

---

## 🛠️ Tech Stack

### **Frontend (Client)**
- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: Vanilla CSS3 with Modern CSS Variables, Responsive Grid/Flexbox, & Custom Glassmorphism
- **Icons**: Custom SVG & Lucide Icons

### **Backend (Server)**
- **Runtime**: [Node.js](https://nodejs.org/)
- **Framework**: [Express.js](https://expressjs.com/) (TypeScript)
- **Database**: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) with [Mongoose ODM](https://mongoosejs.com/)
- **API Architecture**: RESTful API design with CORS configuration and environment isolation

### **Deployment Platform**
- **Frontend Hosting**: Vercel (`frontend/vercel.json`)
- **Backend Hosting**: Render (`backend/`)

---

## 📁 Project Structure

```
MaruthiTOOLS/
├── frontend/                  # React + Vite Client Application
│   ├── src/
│   │   ├── api/               # API service layer & Axios/Fetch handlers
│   │   ├── components/        # Reusable UI components (Header, Footer, Chatbot, Modals)
│   │   ├── pages/             # Page views (Home, Products, Services, About Us, Careers, Contact)
│   │   ├── types/             # Frontend TypeScript type definitions
│   │   ├── App.tsx            # Main App Router & layout
│   │   └── main.tsx           # React entry point
│   ├── public/                # Static assets, images, and audio effects
│   ├── vercel.json            # Deployment routing config for Vercel
│   └── package.json
│
├── backend/                   # Express + TypeScript Server API
│   ├── src/
│   │   ├── config/            # Database connection & server environment config
│   │   ├── controllers/       # Business logic handlers for API endpoints
│   │   ├── models/            # Mongoose Schemas (Inquiry, Application, Product, Career)
│   │   ├── seed/              # Database seeder scripts (careers data)
│   │   └── server.ts          # Express application entrypoint
│   └── package.json
│
├── .env                       # Environment variables configuration
├── .gitignore
└── package.json               # Root monorepo script runner
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/) (v9 or higher)
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) database connection string

---

### Installation & Setup

1. **Clone the Repository**
   ```bash
   git clone https://github.com/7gnikhil/MaruthiTOOLS.git
   cd MaruthiTOOLS
   ```

2. **Install All Dependencies** (Root, Frontend, & Backend)
   ```bash
   npm run install:all
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory (or update existing `.env`):
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/maruthi_toolings
   PORT=5000
   VITE_API_URL=http://localhost:5000/api
   ```

4. **Seed Database (Optional)**
   Populate initial career openings data into MongoDB:
   ```bash
   cd backend
   npm run seed:careers
   cd ..
   ```

---

## 💻 Running Locally

You can run both the frontend client and backend API server simultaneously from the root directory:

```bash
npm run dev
```

Alternatively, run components individually:

- **Frontend Only** (Vite Dev Server on `http://localhost:5173`):
  ```bash
  npm run dev:frontend
  ```

- **Backend Only** (Express API on `http://localhost:5000`):
  ```bash
  npm run dev:backend
  ```

---

## 📦 Production Build

To test or generate production builds locally:

```bash
# Build both frontend and backend
npm run build

# Start backend server in production mode
npm start
```

---

## 📬 Contact & Support

**Maruthi Toolings**  
📍 Hyderabad, Telangana, India  
📧 Email: info@maruthitoolings.com  
🌐 Website: [Maruthi Toolings](https://maruthitoolings.com)

---

*Made with ❤️ for Precision Engineering & Tooling Excellence.*

## Screenshots 

<img width="2839" height="1519" alt="Screenshot 2026-08-20 225327" src="https://github.com/user-attachments/assets/02eb153c-8e02-47f5-8ba7-8ba513dff4af" />

<img width="2834" height="1515" alt="Screenshot 2026-08-20 225356" src="https://github.com/user-attachments/assets/e18a808d-9e66-4ef2-a504-544c999e4787" />

<img width="2843" height="1514" alt="Screenshot 2026-08-20 225441" src="https://github.com/user-attachments/assets/3c851984-10c1-435d-9554-19483d7a1538" />

<img width="2822" height="1506" alt="Screenshot 2026-08-20 225418" src="https://github.com/user-attachments/assets/12ed21a9-7ff1-4f87-ae30-9ef991296ed3" />

<img width="616" height="866" alt="Screenshot 2026-08-20 225453" src="https://github.com/user-attachments/assets/38b6235c-30c9-4d1e-9e89-ac01e557b099" />
