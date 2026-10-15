import { Grid, Card, CardContent, Stack, Typography, Box } from '@mui/material';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import CreditCardRoundedIcon from '@mui/icons-material/CreditCardRounded';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { PageTitle, Status, Stat, Empty, money } from '../components/common';

export default function Dashboard() {
  const a = useQuery({ queryKey: ['accounts', {}], queryFn: () => api.accounts.list() });
  const j = useQuery({ queryKey: ['journals', {}], queryFn: () => api.journals.list() });
  const e = useQuery({ queryKey: ['expenses', {}], queryFn: () => api.expenses.list() });
  const report = useQuery({ queryKey: ['income-dashboard', {}], queryFn: () => api.reports.incomeStatement({}), refetchOnMount: 'always', staleTime: 0 });
  const bs = useQuery({ queryKey: ['bs-dashboard', {}], queryFn: () => api.reports.balanceSheet({}), refetchOnMount: 'always', staleTime: 0 });
  const refresh = () => [a, j, e, report, bs].forEach((x) => x.refetch());
  return <>
    <PageTitle title="Dashboard" subtitle="Accounting overview and recent activity" refresh={refresh} />
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Assets" value={money(bs.data?.totalAssets)} caption="Total assets" icon={<AccountBalanceRoundedIcon />} /></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Revenue" value={money(report.data?.totalRevenue)} caption="Revenue" icon={<TrendingUpRoundedIcon />} /></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Expenses" value={money(report.data?.totalExpenses)} caption="Expenses" icon={<TrendingDownRoundedIcon />} /></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Total Equity" value={money(bs.data?.totalEquity)} caption="Total equity" icon={<AccountBalanceWalletRoundedIcon />} /></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Total Liabilities" value={money(bs.data?.totalLiabilities)} caption="Total liabilities" icon={<CreditCardRoundedIcon />} /></Grid>
    </Grid>
    <Grid container spacing={2} sx={{ mt: 0 }}>
      <Grid item xs={12}><Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent>
        <Typography variant="h6" fontWeight={800}>Recent Activity</Typography>
        <Typography color="text.secondary" fontSize={13} sx={{ mb: 2 }}>Recent journal activity</Typography>
        {j.data?.slice(0, 6).map((x) => <Stack key={x.id} direction="row" alignItems="center" spacing={2} sx={{ py: 1.4, borderTop: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ flex: 1 }}><Typography fontWeight={650}>{x.description || x.reference}</Typography><Typography fontSize={12} color="text.secondary">{x.date} · {x.reference}</Typography></Box><Status value={x.status} /><Typography fontWeight={700}>{money((x.details || []).reduce((s, d) => s + Number(d.debit || 0), 0))}</Typography>
        </Stack>)}
        {!j.isLoading && !j.data?.length && <Empty />}
      </CardContent></Card></Grid>
    </Grid>
  </>;
}
