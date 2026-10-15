import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { errText } from '../components/common';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(errText(err));
    } finally {
      setLoading(false);
    }
  };

  return <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f6f8fb', p: 2 }}>
    <Card sx={{ width: 380, border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}><CardContent sx={{ p: 3 }}>
      <Typography variant="h5" fontWeight={900}>Finance Accounting</Typography>
      <Typography color="text.secondary" fontSize={13} sx={{ mb: 2 }}>Sign in to continue</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <form onSubmit={submit}><Stack spacing={2}>
        <TextField label="Username" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus required />
        <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" variant="contained" disabled={loading || !username || !password}>{loading ? 'Signing in…' : 'Sign in'}</Button>
      </Stack></form>
    </CardContent></Card>
  </Box>;
}
