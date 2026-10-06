<<<<<<< HEAD
# Finance Accounting

Full-stack finance and accounting application with React/Vite, MUI, Express, Sequelize and MySQL.

## Quick start

```bash
cd ~/Documents/FinanceAccounting
./launch.sh
```

The launcher starts the backend when it is not already healthy, starts Vite on `http://127.0.0.1:5173`, writes logs to `.run/`, and opens the browser when `xdg-open` is available.

## Stop / status

```bash
./stop.sh
./status.sh
```

## Manual development

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm start
```

## Backend API

- `GET /api/health`
- `GET/POST /api/accounts`
- `GET/POST /api/journal-entries`
- `POST /api/journal-entries/:id/post`
- `GET/POST /api/expenses`
- `GET/POST /api/payments`
- `GET /api/reports/trial-balance`
- `GET /api/reports/income-statement`
- `GET /api/reports/balance-sheet`
- `GET /api/reports/account-balances`

Report queries accept optional `from=YYYY-MM-DD` and `to=YYYY-MM-DD`. Reports use POSTED journal entries only; the balance sheet is calculated cumulatively through the selected end date.

## Production build

```bash
cd frontend
npm run build
npm run preview
```

The database is configured through `backend/.env`; use `.env.example` as the template. Never commit real database passwords or JWT secrets.
=======
# HelloProject
>>>>>>> 9c85c6deb02a8a2ded1650b9da47fa540500f89a
