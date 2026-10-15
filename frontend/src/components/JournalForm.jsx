import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Select, Stack, TextField } from '@mui/material';

export default function JournalForm({ open, onClose, title, form, setForm, cashAccounts, counterAccounts, cashLabel, counterLabel, amountLabel, onSave, loading, cashField = 'cash_id', counterField = 'revenue_id' }) {
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm"><DialogTitle>{title}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
    <TextField label="Date" type="date" InputLabelProps={{ shrink: true }} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
    <TextField label="Reference" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
    <TextField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
    <FormControl><InputLabel>{cashLabel}</InputLabel><Select label={cashLabel} value={form[cashField] || ''} onChange={(e) => setForm({ ...form, [cashField]: e.target.value })}>{cashAccounts.map((x) => <MenuItem key={x.id} value={x.id}>{x.code} — {x.name}</MenuItem>)}</Select></FormControl>
    <FormControl><InputLabel>{counterLabel}</InputLabel><Select label={counterLabel} value={form[counterField] || ''} onChange={(e) => setForm({ ...form, [counterField]: e.target.value })}>{counterAccounts.map((x) => <MenuItem key={x.id} value={x.id}>{x.code} — {x.name}</MenuItem>)}</Select></FormControl>
    <TextField label={amountLabel} type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
  </Stack></DialogContent><DialogActions><Button onClick={onClose}>Cancel</Button><Button variant="contained" disabled={loading || !form[cashField] || !form[counterField] || Number(form.amount) <= 0} onClick={onSave}>Create</Button></DialogActions></Dialog>;
}
