import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, FormControl, InputLabel, MenuItem, Select, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { api } from '../api/client';
import { PageTitle, Empty, ErrorBox, today, money } from '../components/common';

export default function Reports() {
  const [type, setType] = useState('income');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(today());
  const params = { from: from || undefined, to: to || undefined };
  const q = useQuery({ queryKey: ['report', type, from, to], queryFn: () => (type === 'income' ? api.reports.incomeStatement(params) : type === 'balance' ? api.reports.balanceSheet(params) : api.reports.trialBalance(params)) });
  const data = q.data;
  const sections = type === 'income'
    ? [['Revenue', data?.revenue || [], data?.totalRevenue], ['Expenses', data?.expenses || [], data?.totalExpenses]]
    : type === 'balance'
      ? [['Assets', data?.assets || [], data?.totalAssets], ['Liabilities', data?.liabilities || [], data?.totalLiabilities], ['Equity', data?.equity || [], data?.totalEquity]]
      : [['Accounts', data?.accounts || [], null]];
  return <>
    <PageTitle title="Financial Reports" subtitle="Financial reports for decision-making" refresh={q.refetch} />
    <Card sx={{ mb: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent><Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      <FormControl sx={{ minWidth: 220 }}><InputLabel>Report</InputLabel><Select label="Report" value={type} onChange={(e) => setType(e.target.value)}><MenuItem value="income">Income Statement</MenuItem><MenuItem value="balance">Balance Sheet</MenuItem><MenuItem value="trial">Trial Balance</MenuItem></Select></FormControl>
      <TextField label="From" type="date" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
      <TextField label="To" type="date" InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} />
    </Stack></CardContent></Card>
    <ErrorBox error={q.error} />
    {sections.map(([title, rows, total]) => <Card key={title} sx={{ mb: 2, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent><Stack direction="row" justifyContent="space-between" mb={1}><Typography variant="h6" fontWeight={800}>{title}</Typography>{total !== null && <Typography variant="h6" fontWeight={800}>{money(total)}</Typography>}</Stack><Table size="small"><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Account</TableCell><TableCell>Type</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead><TableBody>{rows.map((x) => <TableRow key={x.id}><TableCell>{x.code}</TableCell><TableCell>{x.name}</TableCell><TableCell>{x.type}</TableCell><TableCell align="right">{money(x.amount ?? x.balance)}</TableCell></TableRow>)}{!rows.length && <TableRow><TableCell colSpan={4}><Empty /></TableCell></TableRow>}</TableBody></Table></CardContent></Card>)}
  </>;
}
