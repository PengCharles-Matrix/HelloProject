import { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, List, ListItem, ListItemText, Divider } from '@mui/material';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Box, Button as MButton, Drawer, IconButton, Toolbar } from '@mui/material';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import ListAltRoundedIcon from '@mui/icons-material/ListAltRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard', en: 'Dashboard', icon: DashboardRoundedIcon },
  { to: '/accounts', label: 'Accounts', en: 'Chart of Accounts', icon: AccountBalanceRoundedIcon },
  { to: '/transactions', label: 'Transaction Record', en: 'Transactions', icon: ListAltRoundedIcon },
  { to: '/income', label: 'Income', en: 'Income', icon: TrendingUpRoundedIcon },
  { to: '/expenses', label: 'Expenses', en: 'Expenses', icon: TrendingDownRoundedIcon },
  { to: '/journals', label: 'Journal Entry', en: 'Journal Entries', icon: ReceiptLongRoundedIcon },
  { to: '/reports', label: 'Financial Reports', en: 'Reports', icon: AssessmentRoundedIcon },
  { to: '/audit', label: 'Audit', en: 'Audit', icon: SecurityRoundedIcon },
];

export default function Layout({ children }) {
  const [mobile, setMobile] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const drawer = <Box sx={{ width: 260, height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#101827', color: '#fff' }}>
    <Box sx={{ px: 2.5, py: 2.4 }}>
      <Typography fontWeight={900} fontSize={20}>Finance Accounting</Typography>
      <Typography sx={{ opacity: .55, fontSize: 12, mt: .3 }}>Accounting Management System</Typography>
    </Box>
    <Box sx={{ px: 1.2, flex: 1 }}>{NAV.map((n) => {
      const I = n.icon;
      const active = location.pathname === n.to;
      return <MButton key={n.to} component={NavLink} to={n.to} onClick={() => setMobile(false)} fullWidth startIcon={<I />} sx={{
        justifyContent: 'flex-start', textAlign: 'left', px: 1.5, py: 1.15, mb: .45, borderRadius: 1.5,
        color: active ? '#fff' : 'rgba(255,255,255,.66)',
        bgcolor: active ? 'rgba(255,255,255,.12)' : 'transparent',
        '&:hover': { bgcolor: 'rgba(255,255,255,.08)' }
      }}>
        <Box><Typography fontSize={14} fontWeight={active ? 750 : 500}>{n.label}</Typography>
        <Typography fontSize={10} sx={{ opacity: .55, textTransform: 'none' }}>{n.en}</Typography></Box>
      </MButton>;
    })}
      <MButton onClick={() => { setAboutOpen(true); setMobile(false); }} fullWidth startIcon={<InfoRoundedIcon />} sx={{
        justifyContent: 'flex-start', textAlign: 'left', px: 1.5, py: 1.15, mb: .45, borderRadius: 1.5,
        color: 'rgba(255,255,255,.66)', bgcolor: 'transparent', '&:hover': { bgcolor: 'rgba(255,255,255,.08)' }
      }}>
        <Box><Typography fontSize={14} fontWeight={500}>About System</Typography>
        <Typography fontSize={10} sx={{ opacity: .55, textTransform: 'none' }}>User Tutor & Features</Typography></Box>
      </MButton>
    </Box>
    <Box sx={{ p: 2, borderTop: '1px solid rgba(255,255,255,.08)' }}>
      {user && <Typography fontSize={12} sx={{ opacity: .8, mb: .5 }}>Signed in as {user.display_name} ({user.role})</Typography>}
      {user && <MButton size="small" variant="outlined" onClick={() => { logout(); navigate('/login'); }} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }}>Sign out</MButton>}
      {!user && <Typography fontSize={12} sx={{ opacity: .55 }}>Accounting Workspace · Local</Typography>}
    </Box>
  </Box>;

  return <>
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f6f8fb' }}>
      <Box component="nav" sx={{ display: { xs: 'none', md: 'block' }, position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 10 }}>{drawer}</Box>
      <Drawer open={mobile} onClose={() => setMobile(false)} sx={{ display: { md: 'none' } }}>{drawer}</Drawer>
      <Box sx={{ flex: 1, ml: { xs: 0, md: '260px' }, minWidth: 0 }}>
        <Toolbar sx={{ display: { xs: 'flex', md: 'none' }, borderBottom: '1px solid', borderColor: 'divider', bgcolor: '#fff' }}><IconButton onClick={() => setMobile(true)}><MenuRoundedIcon /></IconButton><Typography fontWeight={800} sx={{ ml: 1 }}>Finance Accounting</Typography></Toolbar>
        <Box sx={{ maxWidth: 1500, mx: 'auto', p: { xs: 2, sm: 3, lg: 4 } }}>{children}</Box>
      </Box>
    </Box>

    <Dialog open={aboutOpen} onClose={() => setAboutOpen(false)} fullWidth maxWidth="md">
      <DialogTitle>About System — User Tutor & Features</DialogTitle>
      <DialogContent>
        <Typography variant="subtitle1" fontWeight={800} sx={{ mt: 1 }}>Purpose</Typography>
        <Typography color="text.secondary" fontSize={14}>Double-entry accounting system with Document Flows (Orders, Purchases, Payments) and General Journals. Built for learning & internal bookkeeping.</Typography>

        <Typography variant="subtitle1" fontWeight={800} sx={{ mt: 2 }}>Core Concepts</Typography>
        <List dense>
          <ListItem><ListItemText primary="Double-entry: every transaction must balance (debits = credits)." /></ListItem>
          <ListItem><ListItemText primary="POSTED vs DRAFT: only POSTED entries affect Reports. Drafts are invisible." /></ListItem>
          <ListItem><ListItemText primary="No stored balances: all balances computed on demand from journal details." /></ListItem>
          <ListItem><ListItemText primary="Immutable after use: account code/type cannot change once posted." /></ListItem>
          <ListItem><ListItemText primary="Audit trail: key models logged on create/update/delete." /></ListItem>
        </List>

        <Typography variant="subtitle1" fontWeight={800} sx={{ mt: 1 }}>Sidebar Pages</Typography>
        <List dense>
          <ListItem><ListItemText primary="Dashboard: quick overview (Assets/Revenue/Expenses/Net Income + recent journals)." /></ListItem>
          <ListItem><ListItemText primary="Accounts: Chart of Accounts (create/edit/deactivate). Parent-child allowed by type." /></ListItem>
          <ListItem><ListItemText primary="Transaction Record: per-account ledger with running balance + totals." /></ListItem>
          <ListItem><ListItemText primary="Income: derived from revenue journals (or record new journal)." /></ListItem>
          <ListItem><ListItemText primary="Expenses: record cash/AP expense via journal." /></ListItem>
          <ListItem><ListItemText primary="Journal Entry: create multi-line DRAFT journals → Post to affect reports." /></ListItem>
          <ListItem><ListItemText primary="Financial Reports: Trial Balance / Income Statement / Balance Sheet with date filters." /></ListItem>
          <ListItem><ListItemText primary="Asset, Liability & Cash: asset/liability totals and cash & bank balances as of a date." /></ListItem>
          <ListItem><ListItemText primary="Audit: history of changes." /></ListItem>
        </List>

        <Typography variant="subtitle1" fontWeight={800} sx={{ mt: 1 }}>Quick Tutor Flow</Typography>
        <List dense>
          <ListItem><ListItemText primary="1. Create Chart of Accounts (Cash, AR, AP, Sales Revenue, Expenses, etc.)" /></ListItem>
          <ListItem><ListItemText primary="2. Order: create → confirm (posts AR/Revenue/Tax)" /></ListItem>
          <ListItem><ListItemText primary="3. Payment: apply to order (posts Cash vs AR)" /></ListItem>
          <ListItem><ListItemText primary="4. Purchase: create → confirm (posts Expense/AP)" /></ListItem>
          <ListItem><ListItemText primary="5. Reports: verify Trial Balance balances and BS balanced=true" /></ListItem>
          <ListItem><ListItemText primary="6. Corrections: use Reverse (never delete posted entries)" /></ListItem>
        </List>

        <Divider sx={{ my: 2 }} />
        <Typography fontSize={13} color="text.secondary">Tip: If a transaction doesn’t appear in reports, check its status is POSTED.</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setAboutOpen(false)}>Close</Button>
      </DialogActions>
    </Dialog>
  </>;
}
