import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import CreditCardRoundedIcon from '@mui/icons-material/CreditCardRounded';
import { api } from '../api/client';
import { PageTitle, Stat, Empty, ErrorBox, today, money } from '../components/common';

const isCash = (a) => /^10/.test(String(a.code || '')) || /cash|bank/i.test(a.name || '');

export default function BalanceOverview() {
  const [to, setTo] = useState(today());
  const params = { to: to || undefined };
  const bs = useQuery({ queryKey: ['balance-overview', to], queryFn: () => api.reports.balanceSheet(params), refetchOnMount: 'always', staleTime: 0 });
  const ab = useQuery({ queryKey: ['balance-overview-accounts', to], queryFn: () => api.reports.accountBalances(params), refetchOnMount: 'always', staleTime: 0 });
  const refresh = () => [bs, ab].forEach((x) => x.refetch());
  const data = bs.data || {};
  const rows = ab.data || [];
  const cashAccounts = rows
    .filter((x) => x.type === 'ASSET' && isCash(x))
    .map((x) => ({ ...x, amount: Number(x.balance ?? (x.debit - x.credit)) }));
  const cash = cashAccounts.reduce((s, x) => s + x.amount, 0);
  const sections = [
    ['Assets', data.assets || [], data.totalAssets],
    ['Liabilities', data.liabilities || [], data.totalLiabilities],
    ['Cash & Bank', cashAccounts, cash],
  ];
  return <>
    <PageTitle title="Asset, Liability & Cash" subtitle="Overview of assets, liabilities and available cash balances" refresh={refresh} />
    <ErrorBox error={bs.error || ab.error} />
    <Grid container spacing={2}>
      <Grid item xs={12} sm={4}><Stat label="Assets" value={money(data.totalAssets)} caption="Total assets" icon={<AccountBalanceRoundedIcon />} /></Grid>
      <Grid item xs={12} sm={4}><Stat label="Liabilities" value={money(data.totalLiabilities)} caption="Total liabilities" icon={<CreditCardRoundedIcon />} /></Grid>
      <Grid item xs={12} sm={4}><Stat label="Cash Balance" value={money(cash)} caption="Cash & bank accounts" icon={<AccountBalanceWalletRoundedIcon />} /></Grid>
    </Grid>
    <Card sx={{ my: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent><Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
      <Typography sx={{ flex: 1 }} color="text.secondary" fontSize={14}>Balances are computed from posted journal entries.</Typography>
      <TextField label="As of" type="date" InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} />
    </Stack></CardContent></Card>
    {sections.map(([title, list, total]) => <Card key={title} sx={{ mb: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent><Stack direction="row" justifyContent="space-between" mb={1}><Typography variant="h6" fontWeight={800}>{title}</Typography><Typography variant="h6" fontWeight={800}>{money(total)}</Typography></Stack><Table size="small"><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Account</TableCell><TableCell>Type</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead><TableBody>{list.map((x) => <TableRow key={x.id}><TableCell>{x.code}</TableCell><TableCell>{x.name}</TableCell><TableCell>{x.type}</TableCell><TableCell align="right">{money(x.amount ?? x.balance)}</TableCell></TableRow>)}{!list.length && <TableRow><TableCell colSpan={4}><Empty /></TableCell></TableRow>}</TableBody></Table></CardContent></Card>)}
  </>;
}
