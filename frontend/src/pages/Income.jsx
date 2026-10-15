import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { api } from '../api/client';
import { PageTitle, Status, Empty, ErrorBox, today, money } from '../components/common';
import JournalForm from '../components/JournalForm';

const blank = () => ({ date: today(), reference: '', description: '', cash_id: '', revenue_id: '', amount: '' });

export default function Income() {
  const qc = useQueryClient();
  const accounts = useQuery({ queryKey: ['accounts', {}], queryFn: () => api.accounts.list() });
  const journals = useQuery({ queryKey: ['journals', {}], queryFn: () => api.journals.list() });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank());
  const post = useMutation({ mutationFn: api.journals.post, onSuccess: () => { qc.invalidateQueries({ queryKey: ['journals'] }); qc.invalidateQueries({ queryKey: ['account-balances'] }); } });
  const save = useMutation({
    mutationFn: () => api.journals.create({
      reference: form.reference || `INC-${Date.now()}`,
      date: form.date,
      description: form.description || 'Income transaction',
      details: [
        { account_id: form.cash_id, description: 'Receipt of income', debit: Number(form.amount), credit: 0 },
        { account_id: form.revenue_id, description: 'Revenue recognition', debit: 0, credit: Number(form.amount) },
      ],
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['journals'] }); setOpen(false); setForm(blank()); },
  });
  const rows = (journals.data || []).filter((x) => (x.details || []).some((d) => d.Account?.type === 'REVENUE'));
  const cash = accounts.data?.filter((x) => x.type === 'ASSET' && x.is_active) || [];
  const revenue = accounts.data?.filter((x) => x.type === 'REVENUE' && x.is_active) || [];
  return <>
    <PageTitle title="Income" subtitle="Income — derived from posted journal entries" refresh={journals.refetch} action={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setOpen(true)}>Record income</Button>} />
    <Alert severity="info" sx={{ mb: 2 }}>Income is not stored in a separate ledger. Every transaction below is a Journal Entry; the Income Statement reads posted revenue accounts from those entries.</Alert>
    <ErrorBox error={save.error || journals.error || post.error} />
    <TableContainer component={Paper} sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><Table><TableHead><TableRow><TableCell>Date</TableCell><TableCell>Reference</TableCell><TableCell>Description</TableCell><TableCell align="right">Amount</TableCell><TableCell>Status</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead><TableBody>
      {rows.map((x) => { const amount = (x.details || []).filter((d) => d.Account?.type === 'REVENUE').reduce((s, d) => s + Number(d.credit || 0) - Number(d.debit || 0), 0); return <TableRow key={x.id} hover><TableCell>{x.date}</TableCell><TableCell fontWeight={700}>{x.reference}</TableCell><TableCell>{x.description || '—'}</TableCell><TableCell align="right" fontWeight={700}>{money(amount)}</TableCell><TableCell><Status value={x.status} /></TableCell><TableCell align="right">{x.status === 'DRAFT' && <Button size="small" onClick={() => post.mutate(x.id)}>Post</Button>}</TableCell></TableRow>; })}
      {!rows.length && !journals.isLoading && <TableRow><TableCell colSpan={6}><Empty text="No journal entries contain revenue yet." /></TableCell></TableRow>}
    </TableBody></Table></TableContainer>
    <JournalForm open={open} onClose={() => setOpen(false)} title="Record income — create Journal Entry" form={form} setForm={setForm} cashLabel="Debit account (Cash / Bank)" counterLabel="Credit account (Revenue)" amountLabel="Income amount" cashAccounts={cash} counterAccounts={revenue} onSave={() => save.mutate()} loading={save.isPending} />
  </>;
}
