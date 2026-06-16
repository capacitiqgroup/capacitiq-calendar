import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NeoCard } from "@/components/ui-x/NeoCard";
import { formatZAR } from "@/lib/session";
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend } from "recharts";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/analytics")({ component: Analytics });

const PERIODS = ["Today", "This Week", "This Month", "Last Month", "Last 3 Months", "This Year"] as const;
type Period = typeof PERIODS[number];

function pad2(n: number) { return String(n).padStart(2, "0"); }
function ymd(d: Date) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }

function periodRange(p: Period): { start: Date; end: Date } {
  const end = new Date();
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  if (p === "Today") return { start, end };
  if (p === "This Week") {
    const dow = end.getDay() === 0 ? 7 : end.getDay();
    start.setDate(end.getDate() - (dow - 1));
    return { start, end };
  }
  if (p === "This Month") return { start: new Date(end.getFullYear(), end.getMonth(), 1), end };
  if (p === "Last Month") {
    const s = new Date(end.getFullYear(), end.getMonth() - 1, 1);
    const e = new Date(end.getFullYear(), end.getMonth(), 0, 23, 59, 59);
    return { start: s, end: e };
  }
  if (p === "Last 3 Months") {
    const s = new Date(end.getFullYear(), end.getMonth() - 3, 1);
    return { start: s, end };
  }
  return { start: new Date(end.getFullYear(), 0, 1), end };
}

function Analytics() {
  const { bookings, services, contacts } = useAppData();
  const [period, setPeriod] = useState<Period>("This Month");
  const { start, end } = useMemo(() => periodRange(period), [period]);

  const inPeriod = useMemo(
    () => bookings.filter(b => b.start_time >= start && b.start_time <= end),
    [bookings, start, end],
  );

  // Daily volume / revenue chart (capped at ~60 buckets to keep chart readable).
  const dailyData = useMemo(() => {
    const map = new Map<string, { day: string; bookings: number; revenue: number }>();
    const days: Date[] = [];
    const cur = new Date(start); cur.setHours(0, 0, 0, 0);
    while (cur <= end && days.length < 92) {
      days.push(new Date(cur));
      cur.setDate(cur.getDate() + 1);
    }
    for (const d of days) {
      map.set(ymd(d), { day: `${d.getDate()}/${d.getMonth() + 1}`, bookings: 0, revenue: 0 });
    }
    for (const b of inPeriod) {
      const k = ymd(b.start_time);
      const row = map.get(k);
      if (row) {
        row.bookings += 1;
        if (b.status === "completed") row.revenue += b.price;
      }
    }
    return Array.from(map.values());
  }, [inPeriod, start, end]);

  const total = inPeriod.length;
  const confirmed = inPeriod.filter(b => b.status === "confirmed").length;
  const completed = inPeriod.filter(b => b.status === "completed").length;
  const cancelled = inPeriod.filter(b => b.status === "cancelled").length;
  const noShow = inPeriod.filter(b => b.status === "no_show").length;
  const revenue = inPeriod.filter(b => b.status === "completed").reduce((n, b) => n + b.price, 0);
  const safePct = (n: number) => (total ? `${Math.round((n / total) * 100)}%` : "0%");

  /* -------- Client metrics -------- */
  const clientMetrics = useMemo(() => {
    const newClients = contacts.filter(c => c.created_at >= start && c.created_at <= end).length;
    const priorBookerIds = new Set<string>();
    for (const b of bookings) {
      if (b.start_time < start && b.contact_id) priorBookerIds.add(b.contact_id);
    }
    const periodBookerIds = new Set<string>();
    for (const b of inPeriod) {
      if (b.contact_id) periodBookerIds.add(b.contact_id);
    }
    let returning = 0;
    periodBookerIds.forEach(id => { if (priorBookerIds.has(id)) returning += 1; });

    type Agg = { id: string; count: number; spent: number; last: Date };
    const aggMap = new Map<string, Agg>();
    for (const b of inPeriod) {
      if (!b.contact_id) continue;
      const a = aggMap.get(b.contact_id) ?? { id: b.contact_id, count: 0, spent: 0, last: b.start_time };
      a.count += 1;
      a.spent += b.amount_paid || 0;
      if (b.start_time > a.last) a.last = b.start_time;
      aggMap.set(b.contact_id, a);
    }
    const top = Array.from(aggMap.values()).sort((a, b) => b.count - a.count).slice(0, 5);
    return { newClients, returning, top };
  }, [contacts, bookings, inPeriod, start, end]);

  /* -------- Service popularity over time (per ISO-ish week) -------- */
  const popularityData = useMemo(() => {
    // Build week buckets: Monday-starting weeks across the period.
    const weeks: { label: string; key: string; date: Date }[] = [];
    const cur = new Date(start);
    cur.setHours(0, 0, 0, 0);
    const dow0 = cur.getDay() === 0 ? 7 : cur.getDay();
    cur.setDate(cur.getDate() - (dow0 - 1));
    while (cur <= end && weeks.length < 26) {
      weeks.push({
        label: `${cur.getDate()}/${cur.getMonth() + 1}`,
        key: ymd(cur),
        date: new Date(cur),
      });
      cur.setDate(cur.getDate() + 7);
    }
    const rows = weeks.map(w => ({ week: w.label, _ts: +w.date } as Record<string, number | string>));
    for (const sv of services) {
      for (const row of rows) row[sv.id] = 0;
    }
    for (const b of inPeriod) {
      // find the week bucket containing b.start_time
      const t = +b.start_time;
      let idx = -1;
      for (let i = 0; i < weeks.length; i++) {
        const next = i + 1 < weeks.length ? +weeks[i + 1].date : Number.POSITIVE_INFINITY;
        if (t >= +weeks[i].date && t < next) { idx = i; break; }
      }
      if (idx >= 0) {
        const k = b.service_id;
        rows[idx][k] = (Number(rows[idx][k]) || 0) + 1;
      }
    }
    return rows;
  }, [inPeriod, services, start, end]);

  return (
    <AppShell title="Analytics">
      <div className="space-y-5">
        <NeoCard>
          <div className="flex flex-wrap gap-2">
            {PERIODS.map(p => (
              <button key={p} onClick={() => setPeriod(p)} className={cn("chip", period === p ? "bg-[#E6FF2B] text-[#0B4650]" : "bg-[#0B4650]/40 text-white")}>{p}</button>
            ))}
          </div>
        </NeoCard>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <Metric label="Total Bookings" value={total} />
          <Metric label="Confirmed" value={confirmed} />
          <Metric label="Completed" value={completed} />
          <Metric label="Cancellation %" value={safePct(cancelled)} />
          <Metric label="No-Show %" value={safePct(noShow)} />
          <Metric label="Revenue" value={formatZAR(revenue)} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <NeoCard>
            <h3 className="font-display text-white mb-3">Bookings volume</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dailyData}>
                <CartesianGrid stroke="#1A6B7833" />
                <XAxis dataKey="day" stroke="#8A9BA8" tick={{ fontSize: 10 }} />
                <YAxis stroke="#8A9BA8" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#060D0E", border: "1px solid #1A6B78" }} cursor={{ fill: "#0B465033" }} />
                <Bar dataKey="bookings" fill="#E6FF2B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </NeoCard>
          <NeoCard>
            <h3 className="font-display text-white mb-3">Revenue</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyData}>
                <CartesianGrid stroke="#1A6B7833" />
                <XAxis dataKey="day" stroke="#8A9BA8" tick={{ fontSize: 10 }} />
                <YAxis stroke="#8A9BA8" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#060D0E", border: "1px solid #1A6B78" }} />
                <Line type="monotone" dataKey="revenue" stroke="#E6FF2B" strokeWidth={2} dot={{ fill: "#E6FF2B", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </NeoCard>
        </div>

        {/* ---------- Client metrics ---------- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <NeoCard>
            <h3 className="font-display text-white mb-3">Clients in period</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-3 neu-inset text-center">
                <div className="text-2xl font-display text-[#E6FF2B]">{clientMetrics.newClients}</div>
                <div className="text-xs text-[#8A9BA8] mt-1">New clients</div>
              </div>
              <div className="rounded-xl p-3 neu-inset text-center">
                <div className="text-2xl font-display text-[#E6FF2B]">{clientMetrics.returning}</div>
                <div className="text-xs text-[#8A9BA8] mt-1">Returning</div>
              </div>
            </div>
          </NeoCard>
          <NeoCard className="lg:col-span-2">
            <h3 className="font-display text-white mb-3">Top 5 clients</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[#8A9BA8] text-left text-xs">
                  <tr><th className="py-2">Client</th><th>Bookings</th><th>Paid</th><th className="text-right">Last booking</th></tr>
                </thead>
                <tbody>
                  {clientMetrics.top.map(t => {
                    const c = contacts.find(x => x.id === t.id);
                    return (
                      <tr key={t.id} className="border-t border-[#1A6B78]/20">
                        <td className="py-2 text-white">{c?.full_name ?? "—"}</td>
                        <td>{t.count}</td>
                        <td className="text-[#E6FF2B] font-display">{formatZAR(t.spent)}</td>
                        <td className="text-right text-[#8A9BA8]">{t.last.toLocaleDateString("en-ZA")}</td>
                      </tr>
                    );
                  })}
                  {clientMetrics.top.length === 0 && <tr><td colSpan={4} className="text-center text-[#8A9BA8] py-6">No bookings in this period.</td></tr>}
                </tbody>
              </table>
            </div>
          </NeoCard>
        </div>

        {/* ---------- Service performance + popularity over time ---------- */}
        <NeoCard>
          <h3 className="font-display text-white mb-3">Service performance</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[#8A9BA8] text-left text-xs">
                <tr><th className="py-2">Service</th><th>Bookings</th><th>Completion</th><th>Cancel %</th><th className="text-right">Revenue</th></tr>
              </thead>
              <tbody>
                {services.map(sv => {
                  const list = inPeriod.filter(b => b.service_id === sv.id);
                  const comp = list.filter(b => b.status === "completed").length;
                  const canc = list.filter(b => b.status === "cancelled").length;
                  return (
                    <tr key={sv.id} className="border-t border-[#1A6B78]/20">
                      <td className="py-2 text-white">{sv.name}</td>
                      <td>{list.length}</td>
                      <td>{list.length ? Math.round((comp / list.length) * 100) : 0}%</td>
                      <td>{list.length ? Math.round((canc / list.length) * 100) : 0}%</td>
                      <td className="text-right text-[#E6FF2B] font-display">{formatZAR(list.reduce((n, b) => n + b.price, 0))}</td>
                    </tr>
                  );
                })}
                {services.length === 0 && <tr><td colSpan={5} className="text-center text-[#8A9BA8] py-6">No services yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Service popularity over time</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={popularityData}>
              <CartesianGrid stroke="#1A6B7833" />
              <XAxis dataKey="week" stroke="#8A9BA8" tick={{ fontSize: 10 }} />
              <YAxis stroke="#8A9BA8" tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "#060D0E", border: "1px solid #1A6B78" }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {services.map(sv => (
                <Line key={sv.id} type="monotone" dataKey={sv.id} name={sv.name} stroke={sv.color} strokeWidth={2} dot={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </NeoCard>

        <NeoCard>
          <h3 className="font-display text-white mb-3">Busiest times</h3>
          <Heatmap bookings={inPeriod} />
        </NeoCard>
      </div>
    </AppShell>
  );
}

function Metric({ label, value }: { label: string; value: any }) {
  return (
    <NeoCard variant="raised-sm" className="text-center">
      <div className="text-2xl font-display text-[#E6FF2B]">{value}</div>
      <div className="text-xs text-[#8A9BA8] mt-1">{label}</div>
    </NeoCard>
  );
}

const DAYS_MON = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Heatmap({ bookings }: { bookings: { start_time: Date }[] }) {
  // grid[dayIndex 0=Mon..6=Sun][hour 0..23]
  const grid: number[][] = Array.from({ length: 7 }).map(() => Array.from({ length: 24 }).map(() => 0));
  for (const b of bookings) {
    const jsDow = b.start_time.getDay(); // 0=Sun..6=Sat
    const d = jsDow === 0 ? 6 : jsDow - 1; // shift to Mon=0..Sun=6
    grid[d][b.start_time.getHours()] += 1;
  }
  const max = Math.max(...grid.flat(), 1);

  return (
    <div className="overflow-x-auto">
      <div className="inline-grid" style={{ gridTemplateColumns: `48px repeat(24, 20px)` }}>
        <div />
        {Array.from({ length: 24 }).map((_, h) => (
          <div key={h} className="text-[9px] text-[#8A9BA8] text-center">
            {h % 6 === 0 ? `${String(h).padStart(2, "0")}:00` : ""}
          </div>
        ))}
        {grid.map((row, d) => (
          <div key={d} className="contents">
            <div className="text-[10px] text-[#8A9BA8] pr-2 leading-[20px]">{DAYS_MON[d]}</div>
            {row.map((v, h) => {
              const t = v / max;
              // dark teal for 0, lime for max
              const bg = v === 0
                ? "#0a1517"
                : `rgba(230,255,43,${0.18 + t * 0.82})`;
              return (
                <div
                  key={`${d}-${h}`}
                  title={`${DAYS_MON[d]} ${String(h).padStart(2, "0")}:00–${String(h + 1).padStart(2, "0")}:00 · ${v} booking${v === 1 ? "" : "s"}`}
                  className="h-[20px] m-[1px] rounded cursor-help"
                  style={{ background: bg }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
