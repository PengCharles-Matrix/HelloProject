import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import { api } from '../api/client';
import { PageTitle, Empty, ErrorBox } from '../components/common';

export default function Audit() {
  const params = { limit: 200 };
  const q = useQuery({ queryKey: ['audit', params], queryFn: () => api.audit.list(params) });
  return <>
    <PageTitle title="Audit" subtitle="Audit — history of accounting record changes" refresh={q.refetch} />
    <ErrorBox error={q.error} />
    <Card sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}><Chip icon={<SecurityRoundedIcon />} label="Audit trail enabled" color="success" variant="outlined" /><Typography color="text.secondary" sx={{ alignSelf: 'center' }} fontSize={13}>Core accounting records are tracked.</Typography></Stack>
      <TableContainer><Table><TableHead><TableRow><TableCell>Date / Time</TableCell><TableCell>Action</TableCell><TableCell>Entity</TableCell><TableCell>Description</TableCell><TableCell>Actor</TableCell></TableRow></TableHead><TableBody>
        {(q.data || []).map((x) => <TableRow key={x.id}><TableCell>{new Date(x.createdAt || x.created_at).toLocaleString()}</TableCell><TableCell><Chip size="small" label={x.action} variant="outlined" /></TableCell><TableCell>{x.entity}</TableCell><TableCell>{x.description}</TableCell><TableCell>{x.actor}</TableCell></TableRow>)}
        {!q.data?.length && !q.isLoading && <TableRow><TableCell colSpan={5}><Empty text="No audit events yet. Changes made through the accounting system will appear here." /></TableCell></TableRow>}
      </TableBody></Table></TableContainer>
    </CardContent></Card>
  </>;
}
