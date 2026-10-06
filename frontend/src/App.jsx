import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, Drawer, FormControl, Grid, IconButton, InputLabel, MenuItem,
  Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Toolbar, Tooltip, Typography
} from '@mui/material';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { api } from './api/client';

const today = () => new Date().toISOString().slice(0, 10);
const money = v => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const errText = e => e?.response?.data?.error || e?.message || 'Something went wrong';
const NAV = [
  { id:'dashboard', label:'Dashboard', en:'Dashboard', icon:DashboardRoundedIcon },
  { id:'accounts', label:'Accounts', en:'Chart of Accounts', icon:AccountBalanceRoundedIcon },
  { id:'journals', label:'Journal Entry', en:'Journal Entries', icon:ReceiptLongRoundedIcon },
  { id:'reports', label:'Financial Reports', en:'Reports', icon:AssessmentRoundedIcon },
  { id:'audit', label:'Audit', en:'Audit', icon:SecurityRoundedIcon },
];

function PageTitle({title,subtitle,action,refresh}) {
  return <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{mb:3}}>
    <Box><Typography variant="h4" fontWeight={800} letterSpacing="-0.03em">{title}</Typography><Typography color="text.secondary" sx={{mt:.5}}>{subtitle}</Typography></Box>
    <Stack direction="row" spacing={1}>{refresh && <Tooltip title="Refresh"><IconButton onClick={refresh}><RefreshRoundedIcon/></IconButton></Tooltip>}{action}</Stack>
  </Stack>;
}
function Status({value}) {
  const good=['POSTED','COMPLETED','ACTIVE']; const bad=['CANCELLED','REVERSED','INACTIVE'];
  return <Chip size="small" label={value} color={good.includes(value)?'success':bad.includes(value)?'error':'default'} variant={good.includes(value)?'filled':'outlined'}/>;
}
function Stat({label,value,caption,icon}) {
  return <Card sx={{height:'100%',border:'1px solid',borderColor:'divider',boxShadow:'none'}}><CardContent>
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography color="text.secondary" fontSize={13} fontWeight={600}>{label}</Typography><Typography variant="h4" fontWeight={800} sx={{mt:1}}>{value}</Typography>{caption&&<Typography color="text.secondary" fontSize={12} sx={{mt:.5}}>{caption}</Typography>}</Box><Box sx={{p:1.2,borderRadius:2,bgcolor:'action.hover'}}>{icon}</Box></Stack>
  </CardContent></Card>;
}
function Empty({text='No records found.'}) { return <Box sx={{py:7,textAlign:'center',color:'text.secondary'}}>{text}</Box>; }
function ErrorBox({error}) { return error ? <Alert severity="error" sx={{mb:2}}>{errText(error)}</Alert> : null; }

function Dashboard({go}) {
  const a=useQuery({queryKey:['accounts'],queryFn:()=>api.accounts.list()});
  const j=useQuery({queryKey:['journals'],queryFn:()=>api.journals.list()});
  const e=useQuery({queryKey:['expenses'],queryFn:()=>api.expenses.list()});
  const report=useQuery({queryKey:['income-dashboard'],queryFn:()=>api.reports.incomeStatement({}),refetchOnMount:'always',staleTime:0});
  const bs=useQuery({queryKey:['bs-dashboard'],queryFn:()=>api.reports.balanceSheet({}),refetchOnMount:'always',staleTime:0});
  const refresh=()=>[a,j,e,report,bs].forEach(x=>x.refetch());
  return <><PageTitle title="Dashboard" subtitle="Accounting overview and recent activity" refresh={refresh}/>
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Assets" value={money(bs.data?.totalAssets)} caption="Total assets" icon={<AccountBalanceRoundedIcon/>}/></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Revenue" value={money(report.data?.totalRevenue)} caption="Revenue" icon={<TrendingUpRoundedIcon/>}/></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Expenses" value={money(report.data?.totalExpenses)} caption="Expenses" icon={<TrendingDownRoundedIcon/>}/></Grid>
      <Grid item xs={12} sm={6} lg={3}><Stat label="Net Income" value={money(report.data?.netIncome)} caption="Net income" icon={<AssessmentRoundedIcon/>}/></Grid>
    </Grid>
    <Grid container spacing={2} sx={{mt:0}}>
      <Grid item xs={12}><Card sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><CardContent>
        <Typography variant="h6" fontWeight={800}>Recent Activity</Typography>
        <Typography color="text.secondary" fontSize={13} sx={{mb:2}}>Recent journal activity</Typography>
        {j.data?.data?.slice(0,6).map(x=><Stack key={x.id} direction="row" alignItems="center" spacing={2} sx={{py:1.4,borderTop:'1px solid',borderColor:'divider'}}>
          <Box sx={{flex:1}}><Typography fontWeight={650}>{x.description||x.reference}</Typography><Typography fontSize={12} color="text.secondary">{x.date} · {x.reference}</Typography></Box><Status value={x.status}/><Typography fontWeight={700}>{money((x.details||[]).reduce((s,d)=>s+Number(d.debit||0),0))}</Typography>
        </Stack>)}
        {!j.isLoading&&!j.data?.data?.length&&<Empty/>}
      </CardContent></Card></Grid>
    </Grid>
  </>;
}

function Accounts() {
  const qc=useQueryClient(); const q=useQuery({queryKey:['accounts'],queryFn:()=>api.accounts.list({active:''})});
  const [open,setOpen]=useState(false); const [edit,setEdit]=useState(null); const [detail,setDetail]=useState(null); const [detailOpen,setDetailOpen]=useState(false); const blank={code:'',name:'',type:'ASSET',parent_id:'',description:'',is_active:true}; const [form,setForm]=useState(blank);
  const detailQuery=useQuery({queryKey:['account-ledger',detail?.id],queryFn:()=>api.reports.accountLedger(detail.id,{}),enabled:!!detail?.id&&detailOpen,refetchOnMount:'always',staleTime:0});
  const save=useMutation({mutationFn:()=>edit?api.accounts.update(edit.id,form):api.accounts.create(form),onSuccess:()=>{qc.invalidateQueries({queryKey:['accounts']});setOpen(false);}});
  const remove=useMutation({mutationFn:api.accounts.remove,onSuccess:()=>qc.invalidateQueries({queryKey:['accounts']})});
  const rows=q.data?.data||[];
  const openNew=()=>{setEdit(null);setForm(blank);setOpen(true)};
  const editRow=x=>{setEdit(x);setForm({code:x.code,name:x.name,type:x.type,parent_id:x.parent_id||'',description:x.description||'',is_active:!!x.is_active});setOpen(true)};
  const openDetail=x=>{setDetail(x);setDetailOpen(true)};
  return <><PageTitle title="Chart of Accounts" subtitle="Chart of Accounts — manage your accounting account structure" refresh={q.refetch} action={<Button variant="contained" startIcon={<AddRoundedIcon/>} onClick={openNew}>New account</Button>}/>
    <ErrorBox error={q.error||save.error||remove.error}/><TableContainer component={Paper} sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><Table><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Account</TableCell><TableCell>Type</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>
      {rows.map(x=><TableRow key={x.id} hover><TableCell fontWeight={700}>{x.code}</TableCell><TableCell><Typography fontWeight={650}>{x.name}</Typography><Typography fontSize={12} color="text.secondary">{x.description||'—'}</Typography></TableCell><TableCell><Chip label={x.type} size="small" variant="outlined"/></TableCell><TableCell><Status value={x.is_active?'ACTIVE':'INACTIVE'}/></TableCell><TableCell align="right"><Button size="small" onClick={()=>openDetail(x)}>Detail</Button><Button size="small" onClick={()=>editRow(x)}>Edit</Button><Button size="small" color="error" onClick={()=>remove.mutate(x.id)}>Delete</Button></TableCell></TableRow>)}
      {!rows.length&&!q.isLoading&&<TableRow><TableCell colSpan={5}><Empty text="No accounts yet. Create your first Chart of Accounts."/><Box textAlign="center" pb={3}><Button variant="contained" onClick={openNew}>Create account</Button></Box></TableCell></TableRow>}
    </TableBody></Table></TableContainer>
    <Dialog open={detailOpen} onClose={()=>setDetailOpen(false)} fullWidth maxWidth="md"><DialogTitle>{detail?.code} — {detail?.name}</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}>
      {detail&&<Grid container spacing={2}>
        <Grid item xs={12} sm={3}><Stat label="Account Type" value={detail.type} caption={detail.is_active?'Active':'Inactive'} icon={<AccountBalanceRoundedIcon/>}/></Grid>
        <Grid item xs={12} sm={3}><Stat label="Total" value={money(detailQuery.data?.totals?.net)} caption={detail.type==='REVENUE'?'Income generated':detail.type==='EXPENSE'?'Expense incurred':['LIABILITY','EQUITY'].includes(detail.type)?'Credit balance':'Debit balance'} icon={<AssessmentRoundedIcon/>}/></Grid>
        <Grid item xs={12} sm={3}><Stat label="Debit" value={money(detailQuery.data?.totals?.debit)} caption="Posted journal activity" icon={<TrendingUpRoundedIcon/>}/></Grid>
        <Grid item xs={12} sm={3}><Stat label="Credit" value={money(detailQuery.data?.totals?.credit)} caption={detailQuery.data?.totals?.journal_entries!=null?String(detailQuery.data.totals.journal_entries)+' journal entries':'Posted journal activity'} icon={<TrendingDownRoundedIcon/>}/></Grid>
      </Grid>}
      <ErrorBox error={detailQuery.error}/><Typography variant="h6" fontWeight={800}>Account Ledger</Typography><TableContainer component={Paper} sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><Table size="small"><TableHead><TableRow><TableCell>Date</TableCell><TableCell>Reference</TableCell><TableCell>Description</TableCell><TableCell align="right">Debit</TableCell><TableCell align="right">Credit</TableCell><TableCell align="right">Balance</TableCell></TableRow></TableHead><TableBody>{(detailQuery.data?.entries||[]).map(row=><TableRow key={row.id}><TableCell>{row.date}</TableCell><TableCell>{row.reference}</TableCell><TableCell>{row.description||'—'}</TableCell><TableCell align="right">{money(row.debit)}</TableCell><TableCell align="right">{money(row.credit)}</TableCell><TableCell align="right" fontWeight={700}>{money(row.balance)}</TableCell></TableRow>)}{!detailQuery.isLoading&&!detailQuery.data?.entries?.length&&<TableRow><TableCell colSpan={6}><Empty text="No posted journal activity for this account yet."/></TableCell></TableRow>}</TableBody></Table></TableContainer>
    </Stack></DialogContent><DialogActions><Button onClick={()=>setDetailOpen(false)}>Close</Button><Button variant="contained" onClick={()=>{setDetailOpen(false);editRow(detail)}}>Edit Account</Button></DialogActions></Dialog>
    <Dialog open={open} onClose={()=>setOpen(false)} fullWidth maxWidth="sm"><DialogTitle>{edit?'Edit account':'New account'}</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}>
      <TextField label="Code" value={form.code} onChange={e=>setForm({...form,code:e.target.value})} required/><TextField label="Account name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/>
      <FormControl><InputLabel>Type</InputLabel><Select label="Type" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>{['ASSET','LIABILITY','EQUITY','REVENUE','EXPENSE'].map(x=><MenuItem key={x} value={x}>{x}</MenuItem>)}</Select></FormControl>
      <FormControl><InputLabel>Parent account</InputLabel><Select label="Parent account" value={form.parent_id||''} onChange={e=>setForm({...form,parent_id:e.target.value})}><MenuItem value="">None</MenuItem>{rows.filter(x=>x.id!==edit?.id&&x.type===form.type&&x.is_active).map(x=><MenuItem key={x.id} value={x.id}>{x.code} — {x.name}</MenuItem>)}</Select></FormControl>
      <TextField label="Description" multiline minRows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
    </Stack></DialogContent><DialogActions><Button onClick={()=>setOpen(false)}>Cancel</Button><Button variant="contained" disabled={save.isPending||!form.code||!form.name} onClick={()=>save.mutate()}>{edit?'Save':'Create'}</Button></DialogActions></Dialog>
  </>;
}

function Income() {
  const qc=useQueryClient();
  const accounts=useQuery({queryKey:['accounts'],queryFn:()=>api.accounts.list()});
  const journals=useQuery({queryKey:['journals','income'],queryFn:()=>api.journals.list()});
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({date:today(),reference:'',description:'',cash_id:'',revenue_id:'',amount:''});
  const [selected,setSelected]=useState(null);
  const post=useMutation({mutationFn:api.journals.post,onSuccess:()=>{qc.invalidateQueries({queryKey:['journals']});setSelected(null);}});
  const save=useMutation({
    mutationFn:()=>api.journals.create({
      reference:form.reference||`INC-${Date.now()}`,
      date:form.date,
      description:form.description||'Income transaction',
      details:[
        {account_id:form.cash_id,description:'Receipt of income',debit:Number(form.amount),credit:0},
        {account_id:form.revenue_id,description:'Revenue recognition',debit:0,credit:Number(form.amount)}
      ]
    }),
    onSuccess:()=>{qc.invalidateQueries({queryKey:['journals']});setOpen(false);setForm({date:today(),reference:'',description:'',cash_id:'',revenue_id:'',amount:''});}
  });
  const rows=(journals.data?.data||[]).filter(x=>(x.details||[]).some(d=>d.Account?.type==='REVENUE'));
  const cash=accounts.data?.data?.filter(x=>x.type==='ASSET'&&x.is_active)||[];
  const revenue=accounts.data?.data?.filter(x=>x.type==='REVENUE'&&x.is_active)||[];
  return <><PageTitle title="Income" subtitle="Income — derived from posted journal entries" refresh={journals.refetch}/>
    <Alert severity="info" sx={{mb:2}}>Income is not stored in a separate ledger. Every transaction below is a Journal Entry; the Income Statement reads posted revenue accounts from those entries.</Alert>
    <ErrorBox error={save.error||journals.error||post.error}/>
    <TableContainer component={Paper} sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><Table><TableHead><TableRow><TableCell>Date</TableCell><TableCell>Reference</TableCell><TableCell>Description</TableCell><TableCell align="right">Amount</TableCell><TableCell>Status</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead><TableBody>
      {rows.map(x=>{const amount=(x.details||[]).filter(d=>d.Account?.type==='REVENUE').reduce((s,d)=>s+Number(d.credit||0)-Number(d.debit||0),0);return <TableRow key={x.id} hover><TableCell>{x.date}</TableCell><TableCell fontWeight={700}>{x.reference}</TableCell><TableCell>{x.description||'—'}</TableCell><TableCell align="right" fontWeight={700}>{money(amount)}</TableCell><TableCell><Status value={x.status}/></TableCell><TableCell align="right">{x.status==='DRAFT'&&<Button size="small" onClick={()=>post.mutate(x.id)}>Post</Button>}</TableCell></TableRow>})}
      {!rows.length&&!journals.isLoading&&<TableRow><TableCell colSpan={6}><Empty text="No journal entries contain revenue yet."/></TableCell></TableRow>}
    </TableBody></Table></TableContainer>
    <JournalForm open={open} onClose={()=>setOpen(false)} title="Record income — create Journal Entry" form={form} setForm={setForm} cashLabel="Debit account (Cash / Bank)" counterLabel="Credit account (Revenue)" amountLabel="Income amount" cashAccounts={cash} counterAccounts={revenue} onSave={()=>save.mutate()} loading={save.isPending}/>
  </>;
}

function Expenses() {
  const qc=useQueryClient();
  const accounts=useQuery({queryKey:['accounts'],queryFn:()=>api.accounts.list()});
  const journals=useQuery({queryKey:['journals','expenses'],queryFn:()=>api.journals.list()});
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({date:today(),reference:'',description:'',expense_id:'',credit_id:'',amount:''});
  const [selected,setSelected]=useState(null);
  const post=useMutation({mutationFn:api.journals.post,onSuccess:()=>{qc.invalidateQueries({queryKey:['journals']});setSelected(null);}});
  const save=useMutation({
    mutationFn:()=>api.journals.create({
      reference:form.reference||`EXP-${Date.now()}`,
      date:form.date,
      description:form.description||'Expense transaction',
      details:[
        {account_id:form.expense_id,description:'Expense recognition',debit:Number(form.amount),credit:0},
        {account_id:form.credit_id,description:'Payment / liability',debit:0,credit:Number(form.amount)}
      ]
    }),
    onSuccess:()=>{qc.invalidateQueries({queryKey:['journals']});setOpen(false);setForm({date:today(),reference:'',description:'',expense_id:'',credit_id:'',amount:''});}
  });
  const rows=(journals.data?.data||[]).filter(x=>(x.details||[]).some(d=>d.Account?.type==='EXPENSE'));
  const expenseAccounts=accounts.data?.data?.filter(x=>x.type==='EXPENSE'&&x.is_active)||[];
  const creditAccounts=accounts.data?.data?.filter(x=>['ASSET','LIABILITY'].includes(x.type)&&x.is_active)||[];
  return <><PageTitle title="Expenses" subtitle="Expenses — derived from posted journal entries" refresh={journals.refetch}/>
    <Alert severity="info" sx={{mb:2}}>Expenses are posted through Journal Entries. Choose Cash / Bank for an immediate payment or Accounts Payable for a credit purchase.</Alert>
    <ErrorBox error={save.error||journals.error||post.error}/>
    <TableContainer component={Paper} sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><Table><TableHead><TableRow><TableCell>Date</TableCell><TableCell>Reference</TableCell><TableCell>Description</TableCell><TableCell align="right">Amount</TableCell><TableCell>Status</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead><TableBody>
      {rows.map(x=>{const amount=(x.details||[]).filter(d=>d.Account?.type==='EXPENSE').reduce((s,d)=>s+Number(d.debit||0)-Number(d.credit||0),0);return <TableRow key={x.id} hover><TableCell>{x.date}</TableCell><TableCell fontWeight={700}>{x.reference}</TableCell><TableCell>{x.description||'—'}</TableCell><TableCell align="right" fontWeight={700}>{money(amount)}</TableCell><TableCell><Status value={x.status}/></TableCell><TableCell align="right">{x.status==='DRAFT'&&<Button size="small" onClick={()=>post.mutate(x.id)}>Post</Button>}</TableCell></TableRow>})}
      {!rows.length&&!journals.isLoading&&<TableRow><TableCell colSpan={6}><Empty text="No journal entries contain expenses yet."/></TableCell></TableRow>}
    </TableBody></Table></TableContainer>
    <JournalForm open={open} onClose={()=>setOpen(false)} title="Record expense — create Journal Entry" form={form} setForm={setForm} cashLabel="Debit account (Expense)" counterLabel="Credit account (Cash / Bank / Payable)" amountLabel="Expense amount" cashAccounts={expenseAccounts} counterAccounts={creditAccounts} onSave={()=>save.mutate()} loading={save.isPending}/>
  </>;
}

function JournalForm({open,onClose,title,form,setForm,cashAccounts,counterAccounts,cashLabel,counterLabel,amountLabel,onSave,loading}) {
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm"><DialogTitle>{title}</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}><TextField label="Date" type="date" InputLabelProps={{shrink:true}} value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/><TextField label="Reference" value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/><TextField label="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/><FormControl><InputLabel>{cashLabel}</InputLabel><Select label={cashLabel} value={form.cash_id} onChange={e=>setForm({...form,cash_id:e.target.value})}>{cashAccounts.map(x=><MenuItem key={x.id} value={x.id}>{x.code} — {x.name}</MenuItem>)}</Select></FormControl><FormControl><InputLabel>{counterLabel}</InputLabel><Select label={counterLabel} value={form.revenue_id} onChange={e=>setForm({...form,revenue_id:e.target.value})}>{counterAccounts.map(x=><MenuItem key={x.id} value={x.id}>{x.code} — {x.name}</MenuItem>)}</Select></FormControl><TextField label={amountLabel} type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></Stack></DialogContent><DialogActions><Button onClick={onClose}>Cancel</Button><Button variant="contained" disabled={loading||!form.cash_id||!form.revenue_id||Number(form.amount)<=0} onClick={onSave}>Create</Button></DialogActions></Dialog>;
}

function Journals() {
  const qc=useQueryClient(); const q=useQuery({queryKey:['journals'],queryFn:()=>api.journals.list()}); const accounts=useQuery({queryKey:['accounts'],queryFn:()=>api.accounts.list()});
  const [open,setOpen]=useState(false); const [detail,setDetail]=useState(null);
  const blank={date:today(),reference:'',description:'',lines:[{account_id:'',description:'',debit:'',credit:''},{account_id:'',description:'',debit:'',credit:''}]}; const [form,setForm]=useState(blank);
  const setLine=(i,k,v)=>setForm({...form,lines:form.lines.map((x,n)=>n===i?{...x,[k]:v}:x)});
  const addLine=()=>setForm({...form,lines:[...form.lines,{account_id:'',description:'',debit:'',credit:''}]});
  const save=useMutation({mutationFn:()=>api.journals.create({reference:form.reference||`JE-${Date.now()}`,date:form.date,description:form.description,details:form.lines.map(x=>({...x,debit:Number(x.debit||0),credit:Number(x.credit||0)}))}),onSuccess:()=>{qc.invalidateQueries({queryKey:['journals']});setOpen(false);setForm(blank)}});
  const post=useMutation({mutationFn:api.journals.post,onSuccess:async()=>{await qc.invalidateQueries({queryKey:['journals']});await qc.invalidateQueries({queryKey:['account-ledger']});await qc.invalidateQueries({queryKey:['accounts']});await qc.invalidateQueries({queryKey:['income-dashboard']});await qc.invalidateQueries({queryKey:['bs-dashboard']});}});
  const debit=form.lines.reduce((s,x)=>s+Number(x.debit||0),0), credit=form.lines.reduce((s,x)=>s+Number(x.credit||0),0), balanced=Math.abs(debit-credit)<.005;
  return <><PageTitle title="Journal Entry" subtitle="Journal Entry + Journal Entry Detail — record full Debit / Credit entries" refresh={q.refetch} action={<Button variant="contained" startIcon={<AddRoundedIcon/>} onClick={()=>setOpen(true)}>New journal entry</Button>}/><ErrorBox error={q.error||save.error}/><TableContainer component={Paper} sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><Table><TableHead><TableRow><TableCell>Date</TableCell><TableCell>Reference</TableCell><TableCell>Description</TableCell><TableCell align="right">Debit</TableCell><TableCell align="right">Credit</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>{(q.data?.data||[]).map(x=>{const d=(x.details||[]).reduce((s,l)=>s+Number(l.debit||0),0);const c=(x.details||[]).reduce((s,l)=>s+Number(l.credit||0),0);return <TableRow key={x.id} hover><TableCell>{x.date}</TableCell><TableCell fontWeight={700}>{x.reference}</TableCell><TableCell>{x.description||'—'}</TableCell><TableCell align="right">{money(d)}</TableCell><TableCell align="right">{money(c)}</TableCell><TableCell><Status value={x.status}/></TableCell><TableCell align="right"><Button size="small" onClick={()=>setDetail(x)}>Details</Button>{x.status==='DRAFT'&&<Button size="small" onClick={()=>post.mutate(x.id)}>Post</Button>}</TableCell></TableRow>})}{!q.data?.data?.length&&!q.isLoading&&<TableRow><TableCell colSpan={7}><Empty text="No journal entries yet."/></TableCell></TableRow>}</TableBody></Table></TableContainer>
    <Dialog open={open} onClose={()=>setOpen(false)} fullWidth maxWidth="md"><DialogTitle>New Journal Entry</DialogTitle><DialogContent><Stack spacing={2} sx={{pt:1}}><Grid container spacing={2}><Grid item xs={6}><TextField fullWidth label="Date" type="date" InputLabelProps={{shrink:true}} value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></Grid><Grid item xs={6}><TextField fullWidth label="Reference" value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/></Grid></Grid><TextField label="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/><Typography fontWeight={800}>Journal Entry Detail</Typography>{form.lines.map((l,i)=><Grid container spacing={1} key={i}><Grid item xs={12} md={4}><FormControl fullWidth size="small"><InputLabel>Account</InputLabel><Select label="Account" value={l.account_id} onChange={e=>setLine(i,'account_id',e.target.value)}>{(accounts.data?.data||[]).filter(a=>a.is_active).map(a=><MenuItem key={a.id} value={a.id}>{a.code} — {a.name}</MenuItem>)}</Select></FormControl></Grid><Grid item xs={12} md={3}><TextField fullWidth size="small" label="Description" value={l.description} onChange={e=>setLine(i,'description',e.target.value)}/></Grid><Grid item xs={6} md={2}><TextField fullWidth size="small" label="Debit" type="number" value={l.debit} onChange={e=>setLine(i,'debit',e.target.value)}/></Grid><Grid item xs={6} md={2}><TextField fullWidth size="small" label="Credit" type="number" value={l.credit} onChange={e=>setLine(i,'credit',e.target.value)}/></Grid><Grid item xs={12} md={1}><IconButton onClick={()=>setForm({...form,lines:form.lines.filter((_,n)=>n!==i)})} disabled={form.lines.length<=2}><MoreHorizRoundedIcon/></IconButton></Grid></Grid>)}<Button onClick={addLine} sx={{alignSelf:'flex-start'}}>+ Add detail line</Button><Alert severity={balanced?'success':'warning'}>{balanced?'Entry is balanced.':`Debit ${money(debit)} must equal Credit ${money(credit)}.`}</Alert></Stack></DialogContent><DialogActions><Button onClick={()=>setOpen(false)}>Cancel</Button><Button variant="contained" disabled={save.isPending||!balanced||form.lines.some(x=>!x.account_id)} onClick={()=>save.mutate()}>Create entry</Button></DialogActions></Dialog>
    <Dialog open={!!detail} onClose={()=>setDetail(null)} fullWidth maxWidth="md"><DialogTitle>{detail?.reference} — Journal Entry Detail</DialogTitle><DialogContent>{detail&&<Table size="small"><TableHead><TableRow><TableCell>Account</TableCell><TableCell>Description</TableCell><TableCell align="right">Debit</TableCell><TableCell align="right">Credit</TableCell></TableRow></TableHead><TableBody>{(detail.details||[]).map(x=><TableRow key={x.id}><TableCell>{x.Account?.code} — {x.Account?.name}</TableCell><TableCell>{x.description||'—'}</TableCell><TableCell align="right">{money(x.debit)}</TableCell><TableCell align="right">{money(x.credit)}</TableCell></TableRow>)}</TableBody></Table>}</DialogContent><DialogActions><Button onClick={()=>setDetail(null)}>Close</Button></DialogActions></Dialog>
  </>;
}

function Reports() {
  const [type,setType]=useState('income'); const [from,setFrom]=useState(''); const [to,setTo]=useState(today());
  const params={from:from||undefined,to:to||undefined};
  const q=useQuery({queryKey:['report',type,from,to],queryFn:()=>type==='income'?api.reports.incomeStatement(params):type==='balance'?api.reports.balanceSheet(params):api.reports.trialBalance(params)});
  const data=q.data?.data;
  const sections=type==='income'?[['Revenue',data?.revenue||[],data?.totalRevenue],['Expenses',data?.expenses||[],data?.totalExpenses]]:type==='balance'?[['Assets',data?.assets||[],data?.totalAssets],['Liabilities',data?.liabilities||[],data?.totalLiabilities],['Equity',data?.equity||[],data?.totalEquity]]:[['Accounts',data?.accounts||[],null]];
  return <><PageTitle title="Financial Reports" subtitle="Financial reports for decision-making" refresh={q.refetch}/><Card sx={{mb:2,border:'1px solid',borderColor:'divider',boxShadow:'none'}}><CardContent><Stack direction={{xs:'column',md:'row'}} spacing={2}><FormControl sx={{minWidth:220}}><InputLabel>Report</InputLabel><Select label="Report" value={type} onChange={e=>setType(e.target.value)}><MenuItem value="income">Income Statement</MenuItem><MenuItem value="balance">Balance Sheet</MenuItem><MenuItem value="trial">Trial Balance</MenuItem></Select></FormControl><TextField label="From" type="date" InputLabelProps={{shrink:true}} value={from} onChange={e=>setFrom(e.target.value)}/><TextField label="To" type="date" InputLabelProps={{shrink:true}} value={to} onChange={e=>setTo(e.target.value)}/></Stack></CardContent></Card><ErrorBox error={q.error}/>{sections.map(([title,rows,total])=><Card key={title} sx={{mb:2,border:'1px solid',borderColor:'divider',boxShadow:'none'}}><CardContent><Stack direction="row" justifyContent="space-between" mb={1}><Typography variant="h6" fontWeight={800}>{title}</Typography>{total!==null&&<Typography variant="h6" fontWeight={800}>{money(total)}</Typography>}</Stack><Table size="small"><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Account</TableCell><TableCell>Type</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead><TableBody>{rows.map(x=><TableRow key={x.id}><TableCell>{x.code}</TableCell><TableCell>{x.name}</TableCell><TableCell>{x.type}</TableCell><TableCell align="right">{money(x.amount??x.balance)}</TableCell></TableRow>)}{!rows.length&&<TableRow><TableCell colSpan={4}><Empty/></TableCell></TableRow>}</TableBody></Table></CardContent></Card>)}</>;
}

function Audit() {
  const q=useQuery({queryKey:['audit'],queryFn:()=>api.audit.list({limit:200})});
  return <><PageTitle title="Audit" subtitle="Audit — history of accounting record changes" refresh={q.refetch}/><ErrorBox error={q.error}/>
    <Card sx={{border:'1px solid',borderColor:'divider',boxShadow:'none'}}><CardContent><Stack direction="row" spacing={1} sx={{mb:2}}><Chip icon={<SecurityRoundedIcon/>} label="Audit trail enabled" color="success" variant="outlined"/><Typography color="text.secondary" sx={{alignSelf:'center'}} fontSize={13}>Core accounting records are tracked.</Typography></Stack><TableContainer><Table><TableHead><TableRow><TableCell>Date / Time</TableCell><TableCell>Action</TableCell><TableCell>Entity</TableCell><TableCell>Description</TableCell><TableCell>Actor</TableCell></TableRow></TableHead><TableBody>{(q.data?.data||[]).map(x=><TableRow key={x.id}><TableCell>{new Date(x.createdAt||x.created_at).toLocaleString()}</TableCell><TableCell><Chip size="small" label={x.action} variant="outlined"/></TableCell><TableCell>{x.entity}</TableCell><TableCell>{x.description}</TableCell><TableCell>{x.actor}</TableCell></TableRow>)}{!q.data?.data?.length&&!q.isLoading&&<TableRow><TableCell colSpan={5}><Empty text="No audit events yet. Changes made through the accounting system will appear here."/></TableCell></TableRow>}</TableBody></Table></TableContainer></CardContent></Card>
  </>;
}

export default function App() {
  const [page,setPage]=useState('dashboard'); const [mobile,setMobile]=useState(false);
  const current=NAV.find(x=>x.id===page)||NAV[0];
  const content={dashboard:<Dashboard go={setPage}/>,accounts:<Accounts/>,journals:<Journals/>,reports:<Reports/>,audit:<Audit/>}[page];
  const drawer=<Box sx={{width:260,height:'100%',display:'flex',flexDirection:'column',bgcolor:'#101827',color:'#fff'}}>
    <Box sx={{px:2.5,py:2.4}}><Typography fontWeight={900} fontSize={20}>Finance Accounting</Typography><Typography sx={{opacity:.55,fontSize:12,mt:.3}}>Accounting Management System</Typography></Box>
    <Box sx={{px:1.2,flex:1}}>{NAV.map(n=>{const I=n.icon;return <Button key={n.id} onClick={()=>{setPage(n.id);setMobile(false)}} fullWidth startIcon={<I/>} sx={{justifyContent:'flex-start',textAlign:'left',px:1.5,py:1.15,mb:.45,borderRadius:1.5,color:page===n.id?'#fff':'rgba(255,255,255,.66)',bgcolor:page===n.id?'rgba(255,255,255,.12)':'transparent','&:hover':{bgcolor:'rgba(255,255,255,.08)'}}}><Box><Typography fontSize={14} fontWeight={page===n.id?750:500}>{n.label}</Typography><Typography fontSize={10} sx={{opacity:.55,textTransform:'none'}}>{n.en}</Typography></Box></Button>})}</Box>
    <Box sx={{p:2,borderTop:'1px solid rgba(255,255,255,.08)'}}><Typography fontSize={12} sx={{opacity:.55}}>Accounting Workspace</Typography><Typography fontSize={12} sx={{mt:.5}}>Local · FinanceAccounting</Typography></Box>
  </Box>;
  return <Box sx={{display:'flex',minHeight:'100vh',bgcolor:'#f6f8fb'}}>
    <Box component="nav" sx={{display:{xs:'none',md:'block'},position:'fixed',left:0,top:0,bottom:0,zIndex:10}}>{drawer}</Box>
    <Drawer open={mobile} onClose={()=>setMobile(false)} sx={{display:{md:'none'}}}>{drawer}</Drawer>
    <Box sx={{flex:1,ml:{xs:0,md:'260px'},minWidth:0}}>
      <Toolbar sx={{display:{xs:'flex',md:'none'},borderBottom:'1px solid',borderColor:'divider',bgcolor:'#fff'}}><IconButton onClick={()=>setMobile(true)}><MenuRoundedIcon/></IconButton><Typography fontWeight={800} sx={{ml:1}}>Finance Accounting</Typography></Toolbar>
      <Box sx={{maxWidth:1500,mx:'auto',p:{xs:2,sm:3,lg:4}}}>{content}</Box>
    </Box>
  </Box>;
}
