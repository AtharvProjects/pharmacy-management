# Shree Samarth Medical - Pharmacy Management System

A fully functional, offline-first, production-ready pharmacy management software built with Electron, React, Node.js, and SQLite.

## Features

- **Dashboard**: Daily sales, low stock alerts, expiring medicines, fast-moving items.
- **Billing**: Fast invoice generation with GST, discounts, and multiple payment modes (Cash/UPI/Udhaari).
- **Inventory**: Batch-wise medicine tracking, expiry management, stock adjustments.
- **Purchases**: Supplier management and purchase entry.
- **Reports**: Sales analysis, profit & loss, credit/outstanding reports.
- **WhatsApp Integration**: Send invoices directly via WhatsApp Web.
- **PDF Generation**: Print or save professional tax invoices.
- **Offline First**: Uses local SQLite database, no internet required.

## Tech Stack

- **Frontend**: Electron + React + Vite + Tailwind CSS (Glassmorphism UI)
- **Backend**: Node.js + Express
- **Database**: SQLite (better-sqlite3)
- **Styling**: Custom CSS with Glassmorphism variables

## Installation & Setup

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Run in Development Mode**
    This starts the backend server, React dev server, and Electron window.
    ```bash
    npm run electron:dev
    ```

3.  **Build for Production (Windows)**
    To generate the `.exe` installer:
    ```bash
    npm run electron:pack
    ```
    The output installer will be in the `dist-electron` folder.

## Database

The application uses a local SQLite database stored in:
- **Dev**: `data/pharmacy.db` (in project root)
- **Prod**: `%APPDATA%/Shree Samarth Medical/pharmacy.db` (on Windows)

The database schema is automatically created on the first run.

## Project Structure

- `electron/` - Main process code for Electron.
- `server/` - Express backend and Database logic.
- `src/` - React frontend source code.
  - `components/` - Reusable UI components.
  - `pages/` - Application modules (Billing, Inventory, etc.).
  - `services/` - API client and PDF generator.
  - `styles/` - Global CSS and theme variables.

## Usage Guide

1.  **First Run**: Go to **Settings** and configure Shop Name, Address, and License numbers.
2.  **Add Data**: Go to **Suppliers** and add vendors. Then go to **Inventory** or **Purchases** to add medicines and batches.
3.  **Billing**: Go to **Billing**, search for medicines, select customer (optional), and print/save invoice.
