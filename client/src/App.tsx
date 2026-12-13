import { useEffect, useState, FormEvent } from 'react';
import Chart from 'react-apexcharts';
import { api } from './api';

type Summary = { revenue: number; orders: number; newCustomers: number; revenueChange: number; ordersChange: number };
type Point = { date: string; revenue: number };
type Plan = { plan: string; count: number };
type Customer = { _id: string; name: string; email: string; country: string; plan: string; createdAt: string };
type Page = { items: Customer[]; total: number; pages: number };

const money = (n: number) => '$' + n.toLocaleString('en-US');
const Delta = ({ v }: { v: number }) => <span className={v >= 0 ? 'up' : 'down'}>{v >= 0 ? '+' : ''}{v}% vs previous period</span>;

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('demo@pulse.dev');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const r = await api<{ token: string }>('/api/auth/login', { method: 'POST', body: { email, password } });
      localStorage.setItem('pulse_token', r.token);
      onDone();
    } catch (err) { setError((err as Error).message); }
  };
  return (
    <main className="login">
      <h1>Pulse</h1>
      <p>Sign in to see how sales are moving.</p>
      <form onSubmit={submit}>
        <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required /></label>
        <label>Password<input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required /></label>
        {error && <p role="alert" className="down">{error}</p>}
        <button>Sign in</button>
      </form>
    </main>
  );
}

function Dashboard() {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState<Summary>();
  const [series, setSeries] = useState<Point[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [customers, setCustomers] = useState<Page>();

  useEffect(() => {
    api<Summary>(`/api/metrics/summary?days=${days}`).then(setSummary);
    api<Point[]>(`/api/metrics/revenue?days=${days}`).then(setSeries);
  }, [days]);
  useEffect(() => { api<Plan[]>('/api/metrics/plans').then(setPlans); }, []);
  useEffect(() => {
    const t = setTimeout(() => api<Page>(`/api/customers?q=${encodeURIComponent(q)}&page=${page}`).then(setCustomers), 250);
    return () => clearTimeout(t);
  }, [q, page]);

  return (
    <main className="dash">
      <header>
        <h1>Sales this period</h1>
        <div className="range" role="group" aria-label="Date range">
          {[7, 30, 90].map((d) => <button key={d} aria-pressed={d === days} onClick={() => setDays(d)}>{d} days</button>)}
          <button onClick={() => { localStorage.removeItem('pulse_token'); location.reload(); }}>Sign out</button>
        </div>
      </header>

      {summary && (
        <section className="kpis">
          <div><span>Revenue</span><strong>{money(summary.revenue)}</strong><Delta v={summary.revenueChange} /></div>
          <div><span>Orders</span><strong>{summary.orders.toLocaleString()}</strong><Delta v={summary.ordersChange} /></div>
          <div><span>New customers</span><strong>{summary.newCustomers}</strong></div>
        </section>
      )}

      <section className="charts">
        <div className="wide">
          <h2>Daily revenue</h2>
          <Chart type="area" height={300}
            series={[{ name: 'Revenue', data: series.map((p) => p.revenue) }]}
            options={{ chart: { toolbar: { show: false }, fontFamily: 'inherit' }, colors: ['#0F9D8A'], stroke: { width: 2, curve: 'smooth' },
              fill: { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0 } }, dataLabels: { enabled: false },
              xaxis: { categories: series.map((p) => p.date), tickAmount: 6, labels: { rotate: 0 } },
              yaxis: { labels: { formatter: (v) => money(Math.round(v)) } } }} />
        </div>
        <div>
          <h2>Customers by plan</h2>
          <Chart type="donut" height={300} series={plans.map((p) => p.count)}
            options={{ labels: plans.map((p) => p.plan), colors: ['#101820', '#0F9D8A', '#E8A33D'], legend: { position: 'bottom' }, stroke: { width: 0 } }} />
        </div>
      </section>

      <section>
        <div className="tablehead">
          <h2>Customers</h2>
          <input placeholder="Search by name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search customers" />
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Plan</th><th>Country</th><th>Joined</th></tr></thead>
            <tbody>
              {customers?.items.map((c) => (
                <tr key={c._id}><td>{c.name}</td><td>{c.email}</td><td>{c.plan}</td><td>{c.country}</td><td>{new Date(c.createdAt).toLocaleDateString()}</td></tr>
              ))}
              {customers && !customers.items.length && <tr><td colSpan={5}>No customers match "{q}". Try a different name or email.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {customers?.pages ?? 1}</span>
          <button disabled={page >= (customers?.pages ?? 1)} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem('pulse_token'));
  return authed ? <Dashboard /> : <Login onDone={() => setAuthed(true)} />;
}
