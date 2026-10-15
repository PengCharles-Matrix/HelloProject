import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Box } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { api } from '../api/client';
import { PageTitle, Status, Empty, ErrorBox } from '../components/common';

const blank = { code: '', name: '', type: 'ASSET', parent_id: '', description: '', is_active: true };

const ROLE_LABEL = { PARENT: 'Parent account', CHILD: 'Child (sub) account', BOTH: 'Parent & child', STANDALONE: 'Standalone account' };
const ROLE_COLOR = { PARENT: 'primary', CHILD: 'secondary', BOTH: 'warning', STANDALONE: 'default' };

function HierarchyPanel({ item }) {
  const role = item.hierarchy_role || 'STANDALONE';
  const children = item.children || [];
  return <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2, p: 2, bgcolor: 'action.hover' }}>
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
      <Typography fontWeight={700} fontSize={14}>Account hierarchy</Typography>
      <Chip size="small" color={ROLE_COLOR[role]} label={ROLE_LABEL[role]} />
    </Stack>
    <Stack spacing={1.5}>
      <Box>
        <Typography fontSize={12} fontWeight={700} color="text.secondary" textTransform="uppercase" letterSpacing="0.04em">Parent account</Typography>
        {item.parent
          ? <Chip size="small" variant="outlined" color={item.parent.is_active ? 'default' : 'error'} label={`${item.parent.code} — ${item.parent.name}`} sx={{ mt: .5 }} />
          : <Typography fontSize={13} color="text.secondary" sx={{ mt: .5 }}>None — this is a top-level account.</Typography>}
      </Box>
      <Box>
        <Typography fontSize={12} fontWeight={700} color="text.secondary" textTransform="uppercase" letterSpacing="0.04em">Child accounts ({children.length})</Typography>
        {children.length
          ? <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: .5 }}>{children.map((c) => <Chip key={c.id} size="small" variant="outlined" color={c.is_active ? 'default' : 'error'} label={`${c.code} — ${c.name}`} />)}</Stack>
          : <Typography fontSize={13} color="text.secondary" sx={{ mt: .5 }}>This account has no child accounts.</Typography>}
      </Box>
      {(item.posted_journal_usage || item.journal_usage || item.expense_usage) ? <Box>
        <Typography fontSize={12} fontWeight={700} color="text.secondary" textTransform="uppercase" letterSpacing="0.04em">Usage</Typography>
        <Typography fontSize={13} color="text.secondary" sx={{ mt: .5 }}>{item.posted_journal_usage || 0} posted journal lines · {item.journal_usage || 0} total journal lines · {item.expense_usage || 0} expenses</Typography>
      </Box> : null}
    </Stack>
  </Box>;
}

export default function Accounts() {
  const qc = useQueryClient();
  const params = { active: '' };
  const q = useQuery({ queryKey: ['accounts', params], queryFn: () => api.accounts.list(params) });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(blank);
  const save = useMutation({ mutationFn: () => (edit ? api.accounts.update(edit.id, form) : api.accounts.create(form)), onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); setOpen(false); } });
  const remove = useMutation({ mutationFn: api.accounts.remove, onSuccess: () => qc.invalidateQueries({ queryKey: ['accounts'] }) });
  const rows = q.data || [];
  const openNew = () => { setEdit(null); setForm(blank); setOpen(true); };
  const editRow = (x) => { setEdit(x); setForm({ code: x.code, name: x.name, type: x.type, parent_id: x.parent_id || '', description: x.description || '', is_active: !!x.is_active }); setOpen(true); };
  return <>
    <PageTitle title="Chart of Accounts" subtitle="Chart of Accounts — manage your accounting account structure" refresh={q.refetch} action={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openNew}>New account</Button>} />
    <ErrorBox error={q.error || save.error || remove.error} />
    <TableContainer component={Paper} sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><Table><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Account</TableCell><TableCell>Type</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>
      {rows.map((x) => <TableRow key={x.id} hover><TableCell fontWeight={700}>{x.code}</TableCell><TableCell><Typography fontWeight={650}>{x.name}</Typography><Typography fontSize={12} color="text.secondary">{x.description || '—'}</Typography></TableCell><TableCell><Chip label={x.type} size="small" variant="outlined" /></TableCell><TableCell><Status value={x.is_active ? 'ACTIVE' : 'INACTIVE'} /></TableCell><TableCell align="right"><Button size="small" onClick={() => editRow(x)}>Edit</Button><Button size="small" color="error" onClick={() => remove.mutate(x.id)}>Delete</Button></TableCell></TableRow>)}
      {!rows.length && !q.isLoading && <TableRow><TableCell colSpan={5}><Empty text="No accounts yet. Create your first Chart of Accounts." /><Box textAlign="center" pb={3}><Button variant="contained" onClick={openNew}>Create account</Button></Box></TableCell></TableRow>}
    </TableBody></Table></TableContainer>
    <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm"><DialogTitle>{edit ? 'Edit account' : 'New account'}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
      <TextField label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
      <TextField label="Account name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      <FormControl><InputLabel>Type</InputLabel><Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}</Select></FormControl>
      <FormControl><InputLabel>Parent account</InputLabel><Select label="Parent account" value={form.parent_id || ''} onChange={(e) => setForm({ ...form, parent_id: e.target.value })}><MenuItem value="">None</MenuItem>{rows.filter((x) => x.id !== edit?.id && x.type === form.type && x.is_active).map((x) => <MenuItem key={x.id} value={x.id}>{x.code} — {x.name}</MenuItem>)}</Select></FormControl>
      <TextField label="Description" multiline minRows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      {edit && <HierarchyPanel item={edit} />}
    </Stack></DialogContent><DialogActions><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="contained" disabled={save.isPending || !form.code || !form.name} onClick={() => save.mutate()}>{edit ? 'Save' : 'Create'}</Button></DialogActions></Dialog>
  </>;
}
