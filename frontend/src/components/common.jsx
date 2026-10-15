import { Alert, Box, Card, CardContent, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';

export const today = () => new Date().toISOString().slice(0, 10);
export const money = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const errText = (e) => e?.response?.data?.error || e?.message || 'Something went wrong';

export function PageTitle({ title, subtitle, action, refresh }) {
  return <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
    <Box><Typography variant="h4" fontWeight={800} letterSpacing="-0.03em">{title}</Typography><Typography color="text.secondary" sx={{ mt: .5 }}>{subtitle}</Typography></Box>
    <Stack direction="row" spacing={1}>{refresh && <Tooltip title="Refresh"><IconButton onClick={refresh}><RefreshRoundedIcon /></IconButton></Tooltip>}{action}</Stack>
  </Stack>;
}

export function Status({ value }) {
  const good = ['POSTED', 'COMPLETED', 'ACTIVE'];
  const bad = ['CANCELLED', 'REVERSED', 'INACTIVE'];
  return <Chip size="small" label={value} color={good.includes(value) ? 'success' : bad.includes(value) ? 'error' : 'default'} variant={good.includes(value) ? 'filled' : 'outlined'} />;
}

export function Stat({ label, value, caption, icon }) {
  return <Card sx={{ height: '100%', border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography color="text.secondary" fontSize={13} fontWeight={600}>{label}</Typography><Typography variant="h4" fontWeight={800} sx={{ mt: 1 }}>{value}</Typography>{caption && <Typography color="text.secondary" fontSize={12} sx={{ mt: .5 }}>{caption}</Typography>}</Box><Box sx={{ p: 1.2, borderRadius: 2, bgcolor: 'action.hover' }}>{icon}</Box></Stack>
  </CardContent></Card>;
}

export function Empty({ text = 'No records found.' }) {
  return <Box sx={{ py: 7, textAlign: 'center', color: 'text.secondary' }}>{text}</Box>;
}

export function ErrorBox({ error }) {
  return error ? <Alert severity="error" sx={{ mb: 2 }}>{errText(error)}</Alert> : null;
}
