import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Card, CardContent, Chip, Grid, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableFooter, TableHead, TableRow, Tabs, Typography } from '@mui/material';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { api } from '../api/client';
import { PageTitle, Status, Stat, Empty, ErrorBox, money } from '../components/common';

export default function TransactionRecord() {
  const accounts = useQuery({ queryKey: ['accounts', { active: '' }], queryFn: () => api.accounts.list({ active: '' }) });
  const balances = useQuery({ queryKey: ['account-balances', {}], queryFn: () => api.reports.accountBalances({}), refetchOnMount: 'always', staleTime: 0 });
  const [sel, setSel] = useState(null);
  const tabs = (accounts.data || []).slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const bals = balances.data || [];
  const active = tabs.find((x) => x.id === sel) || tabs[0] || null;
  const ledger = useQuery({ queryKey: ['account-ledger', active?.id], queryFn: () => api.reports.accountLedger(active.id, {}), enabled: !!active?.id, refetchOnMount: 'always', staleTime: 0 });
  const t = ledger.data?.totals;
  const refresh = () => { accounts.refetch(); balances.refetch(); ledger.refetch(); };
  return <>
    <PageTitle title="Transaction Record" subtitle="Transaction Record — account ledgers split per account with their own totals" refresh={refresh} />
    <ErrorBox error={accounts.error || balances.error || ledger.error} />
    <Card sx={{ mb: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent sx={{ pb: 1 }}>
      <Typography variant="h6" fontWeight={800}>Accounts</Typography><Typography color="text.secondary" fontSize={13} sx={{ mb: 1 }}>Every account has its own tab with its transaction record and total.</Typography>
      <Tabs value={active ? active.id : ''} onChange={(e, v) => setSel(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        {tabs.map((x) => <Tab key={x.id} value={x.id} label={<Box sx={{ textAlign: 'left', py: .5 }}><Typography fontSize={13} fontWeight={700}>{x.code} — {x.name}</Typography><Typography fontSize={11} color="text.secondary">{money((bals.find((b) => String(b.id) === String(x.id)) || {}).balance)}</Typography></Box>} />)}
      </Tabs>
      {!tabs.length && !accounts.isLoading && <Empty text="No accounts yet." />}
      {accounts.isLoading && <Empty text="Loading accounts…" />}
    </CardContent></Card>
    {active && <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}><Box><Typography variant="h6" fontWeight={800}>{active.code} — {active.name}</Typography><Typography color="text.secondary" fontSize={13}>{active.description || 'Posted journal activity for this account'}</Typography></Box><Stack direction="row" spacing={1}><Chip size="small" label={active.type} variant="outlined" /><Status value={active.is_active ? 'ACTIVE' : 'INACTIVE'} /></Stack></Stack>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}><Stat label={active.type === 'REVENUE' ? 'Total Revenue' : 'Total'} value={active.type === 'REVENUE' ? money((t?.credit || 0) - (t?.debit || 0)) : money(t?.net)} caption={active.type === 'REVENUE' ? 'Credit - Debit' : active.type === 'EXPENSE' ? 'Expense incurred' : ['LIABILITY', 'EQUITY'].includes(active.type) ? 'Credit balance' : 'Debit balance'} icon={<AssessmentRoundedIcon />} /></Grid>
        <Grid item xs={12} sm={6} lg={3}><Stat label="Debit" value={money(t?.debit)} caption="Posted journal activity" icon={<TrendingUpRoundedIcon />} /></Grid>
        <Grid item xs={12} sm={6} lg={3}><Stat label="Credit" value={money(t?.credit)} caption="Posted journal activity" icon={<TrendingDownRoundedIcon />} /></Grid>
        <Grid item xs={12} sm={6} lg={3}><Stat label="Journal Entries" value={t?.journal_entries ?? 0} caption="Distinct entries on this account" icon={<ReceiptLongRoundedIcon />} /></Grid>
      </Grid>
      <Typography variant="h6" fontWeight={800} sx={{ mt: 3, mb: 1 }}>Transaction Record</Typography>
      <TableContainer component={Paper} sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><Table size="small"><TableHead><TableRow><TableCell>Date</TableCell><TableCell>Reference</TableCell><TableCell>Description</TableCell><TableCell align="right">Debit</TableCell><TableCell align="right">Credit</TableCell><TableCell align="right">Balance</TableCell></TableRow></TableHead>
        <TableBody>{(ledger.data?.entries || []).map((row) => <TableRow key={row.id}><TableCell>{row.date}</TableCell><TableCell>{row.reference}</TableCell><TableCell>{row.description || '—'}</TableCell><TableCell align="right">{money(row.debit)}</TableCell><TableCell align="right">{money(row.credit)}</TableCell><TableCell align="right" fontWeight={700}>{money(row.balance)}</TableCell></TableRow>)}{!ledger.isLoading && !ledger.data?.entries?.length && <TableRow><TableCell colSpan={6}><Empty text="No posted journal activity for this account yet." /></TableCell></TableRow>}{ledger.isLoading && <TableRow><TableCell colSpan={6}><Empty text="Loading transaction record…" /></TableCell></TableRow>}</TableBody>
        {t && <TableFooter><TableRow><TableCell colSpan={3} fontWeight={800}>Total — {active.code}</TableCell><TableCell align="right" fontWeight={800}>{money(t.debit)}</TableCell><TableCell align="right" fontWeight={800}>{money(t.credit)}</TableCell><TableCell align="right" fontWeight={800}>{money(active.type === 'REVENUE' ? (t.credit - t.debit) : t.net)}</TableCell></TableRow></TableFooter>}
      </Table></TableContainer>
    </CardContent></Card>}
  </>;
}
