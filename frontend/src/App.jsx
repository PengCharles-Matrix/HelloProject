import { Navigate, Route, Routes } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Accounts from './pages/Accounts';
import TransactionRecord from './pages/TransactionRecord';
import Income from './pages/Income';
import Expenses from './pages/Expenses';
import Journals from './pages/Journals';
import Reports from './pages/Reports';
import BalanceOverview from './pages/BalanceOverview';
import Audit from './pages/Audit';
import Login from './pages/Login';

export default function App() {
  const { ready, authRequired, user } = useAuth();

  if (!ready) {
    return <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CircularProgress /></Box>;
  }

  if (authRequired && !user) {
    return <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>;
  }

  return <Layout>
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/accounts" element={<Accounts />} />
      <Route path="/transactions" element={<TransactionRecord />} />
      <Route path="/income" element={<Income />} />
      <Route path="/expenses" element={<Expenses />} />
      <Route path="/journals" element={<Journals />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/balance-overview" element={<BalanceOverview />} />
      <Route path="/audit" element={<Audit />} />
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Layout>;
}
