# LifeLink - Blood Donor Management System

**Course:** INS3044 – IT Project Management (Final Project – Topic 3)  
**Live Prototype:** [https://life-link-khaki.vercel.app/](https://life-link-khaki.vercel.app/)

---

## Project Overview
**LifeLink** is a functional web-based prototype developed as part of the Project Management Plan (PMP) for the **Blood Donor Management System Project**. The system is designed to facilitate the efficient coordination of blood donation activities, manage donor records, track blood inventory, and ensure a timely and adequate blood supply for healthcare facilities.

---

## Core Functionalities (In-Scope)
The prototype demonstrates the core workflows defined in the Project Scope and Work Breakdown Structure (WBS):

1. **Donor Registration & Profile Management:**
   * Register new blood donors with personal information, blood type, and health eligibility status.
   * View and manage donation history and upcoming eligibility dates.
2. **Blood Donation Scheduling & Event Coordination:**
   * Browse upcoming blood drives/campaigns and book donation appointments.
   * Manage appointment statuses (Scheduled, Completed, Cancelled).
3. **Blood Inventory & Stock Tracking:**
   * Real-time monitoring of available blood units categorized by blood group (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`).
   * Track expiration dates and low-stock alerts to support timely replenishment.
4. **Blood Request & Distribution Management:**
   * Submit and process urgent blood requests from hospitals/medical centers.
   * Match available blood units with incoming requests and update inventory automatically.

---

## Tech Stack & Architecture
The repository is organized into a 3-tier full-stack architecture:

* **Frontend (`/frontend`):** Built with **TypeScript** (React/Next.js) and deployed on **Vercel** for responsive UI/UX across desktop and mobile devices.
* **Backend (`/backend`):** RESTful API services handling business logic, validation, and data routing.
* **Database (`/database`):** Relational database schema and stored procedures written in **PLpgSQL / PostgreSQL**.

---

## Repository Structure
```text
LifeLink/
├── frontend/       # Client-side web application (TypeScript)
├── backend/        # Server-side API & business logic
├── database/       # Database schema, SQL scripts & triggers (PLpgSQL)
└── README.md       # Project documentation & demo guide
