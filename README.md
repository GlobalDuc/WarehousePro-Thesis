# WarehousePro — Smart Inventory & Warehouse Management System

Frontend web application for **WarehousePro** (Undergraduate Thesis at International University — VNU-HCM), a smart inventory and warehouse operations platform featuring QR/barcode scanning, invoice OCR extraction, real-time SignalR updates, AI assistant integration, multi-language support, and Docker/Nginx deployment.

🔗 **Live Demo:** [warehouse-pro-thesis.vercel.app](https://warehouse-pro-thesis.vercel.app)

---

## Key Features

- **Real-Time Inventory & Transactions:** Product catalog, inbound/outbound stock transactions, order tracking, partner management, and debt reporting (`ProductPage`, `TransactionPage`, `OrderPage`, `DebtPage`).
- **QR & Barcode Scanning:** Integrated camera-based scanner via `html5-qrcode` for quick product lookups and warehouse location tracking (`QRScannerPage`, `GlobalScannerModal`, `LocationMap`).
- **Invoice OCR Extraction:** Client-side optical character recognition using `tesseract.js` (`InvoiceScanner`) to extract invoice text during stock intake workflows.
- **AI Assistant Widget:** In-app conversational assistant (`ProChatWidget` + `aiService`) connected to the backend `/Chat/ask` endpoint and SignalR (`@microsoft/signalr`) for live operational assistance.
- **Analytics, Export & Audit Trail:** Interactive charts with `recharts`, Excel export via `xlsx` & `file-saver`, email template management, and audit logs (`AuditLogPage`, `InventoryReportPage`).
- **Internationalization & Theming:** English / Vietnamese switching (`i18next` / `react-i18next`) and configurable theme & currency contexts.

---

## Tech Stack

- **Core:** React 19, Vite 7, React Router DOM v7
- **UI & Styling:** Ant Design 6, Tailwind CSS 3, Sass
- **Real-Time & Networking:** Axios, `@microsoft/signalr`
- **Scanning & Document Tools:** `html5-qrcode`, `tesseract.js`, `xlsx`, `file-saver`, `recharts`
- **Deployment:** Multi-stage `Dockerfile` (`node:22-alpine` -> `nginx:alpine`), `nginx.conf` SPA routing, Vercel

---

## Project Structure

```text
src/
├── components/     # Chat widget, QR/barcode & OCR scanners, modals, location map
├── config/         # Ant Design theme configuration
├── context/        # Currency and Theme providers
├── hooks/          # Custom hooks (e.g., useExcelExport)
├── i18n/           # EN / VI localization resources
├── layouts/        # Main application shell layout
├── pages/          # Dashboard, Products, Warehouses, Transactions, Reports, Audit Logs
├── router/         # AppRouter & ProtectedRoute
└── services/       # Axios client & domain API services (auth, ai, inventory, etc.)
```

---

## Getting Started

### Prerequisites
- Node.js 22+ (or Docker)

### Local Development
```bash
npm install --legacy-peer-deps
npm run dev
```

### Build & Preview Production Bundle
```bash
npm run build
npm run preview
```

### Run with Docker (Nginx)
```bash
docker build -t warehousepro-frontend .
docker run -p 8080:80 warehousepro-frontend
```
Then open `http://localhost:8080`.
