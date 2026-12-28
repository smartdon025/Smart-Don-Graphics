import { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, TrendingUp } from 'lucide-react';
import { OrderTrackDoc, StudioInquiry } from '../services/studioStore';
import { parseOrderMoneyAmount } from '../services/paystackSync';
import { sanitizeReceiptProductName } from '../utils/receiptGenerator';

type ChartRange = '7d' | '30d';

interface TrendBucket {
  dateKey: string;
  label: string;
  fullLabel: string;
  paidRevenue: number;
  pendingRevenue: number;
  orders: number;
}

interface StatusSlice {
  name: string;
  value: number;
  revenue: number;
  color: string;
}

interface ServiceBar {
  name: string;
  shortName: string;
  revenue: number;
  orders: number;
}

interface StudioRevenueChartsProps {
  inquiries: StudioInquiry[];
  orderTracksMap: Record<string, OrderTrackDoc>;
}

function getLocalDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startOfLocalDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function formatGhsShort(val: number): string {
  if (val >= 1000) {
    const k = val / 1000;
    return `₵${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `₵${Math.round(val)}`;
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: TrendBucket }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-lg px-3 py-2.5 text-xs space-y-1">
      <p className="font-display font-extrabold text-[#14123a] dark:text-white">{row.fullLabel}</p>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="inline-flex items-center gap-1.5 text-[#5b5880] dark:text-[#b3afdd]">
          <span className="w-2 h-2 rounded-full bg-[#1faa59]" />
          Paid
        </span>
        <span className="font-bold text-[#17893f] dark:text-[#7ef0a8]">
          GH₵{row.paidRevenue.toLocaleString()}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="inline-flex items-center gap-1.5 text-[#5b5880] dark:text-[#b3afdd]">
          <span className="w-2 h-2 rounded-full bg-[#ffb400]" />
          Pending / Deposit
        </span>
        <span className="font-bold text-[#b87b00] dark:text-[#ffd56b]">
          GH₵{row.pendingRevenue.toLocaleString()}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums pt-0.5 border-t border-[#ece8ff] dark:border-[#2d2a6b]">
        <span className="inline-flex items-center gap-1.5 text-[#5b5880] dark:text-[#b3afdd]">
          <span className="w-2 h-2 rounded-full bg-[#3a36ff]" />
          Orders
        </span>
        <span className="font-bold text-[#14123a] dark:text-white">
          {row.orders} order{row.orders === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}

function ServiceTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ServiceBar }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-lg px-3 py-2 text-xs space-y-0.5">
      <p className="font-display font-bold text-[#14123a] dark:text-white">{row.name}</p>
      <p className="text-[#17893f] dark:text-[#7ef0a8] font-bold tabular-nums">
        GH₵{row.revenue.toLocaleString()}
      </p>
      <p className="text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
        {row.orders} order{row.orders === 1 ? '' : 's'}
      </p>
    </div>
  );
}

export function StudioRevenueCharts({ inquiries, orderTracksMap }: StudioRevenueChartsProps) {
  const [range, setRange] = useState<ChartRange>('7d');

  const analytics = useMemo(() => {
    const days = range === '7d' ? 7 : 30;
    const todayStart = startOfLocalDay(Date.now());
    const buckets: TrendBucket[] = [];
    const bucketByKey = new Map<string, TrendBucket>();

    for (let i = days - 1; i >= 0; i--) {
      const dayMs = todayStart - i * 86_400_000;
      const d = new Date(dayMs);
      const dateKey = getLocalDateKey(dayMs);
      const label =
        range === '7d'
          ? d.toLocaleDateString(undefined, { weekday: 'short' })
          : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      const fullLabel = d.toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const entry: TrendBucket = {
        dateKey,
        label,
        fullLabel,
        paidRevenue: 0,
        pendingRevenue: 0,
        orders: 0,
      };
      buckets.push(entry);
      bucketByKey.set(dateKey, entry);
    }

    const seenTrackCodes = new Set<string>();
    let periodPaid = 0;
    let periodPending = 0;
    let periodOrders = 0;
    let periodPaidOrders = 0;

    let statusPaidCount = 0;
    let statusPaidRev = 0;
    let statusDepositCount = 0;
    let statusDepositRev = 0;
    let statusUnpaidCount = 0;
    let statusUnpaidRev = 0;

    const serviceMap = new Map<string, { orders: number; revenue: number }>();

    const recordOrder = (params: {
      createdAtMs: number;
      revenueAtMs: number;
      amountGhs: number;
      status: 'paid' | 'deposit_paid' | 'unpaid';
      serviceName: string;
    }) => {
      const createdKey = getLocalDateKey(params.createdAtMs);
      const revKey = getLocalDateKey(params.revenueAtMs);
      const createdBucket = bucketByKey.get(createdKey);
      const revBucket = bucketByKey.get(revKey);

      if (createdBucket) {
        createdBucket.orders += 1;
        periodOrders += 1;
      }

      if (params.status === 'paid') {
        if (revBucket) {
          revBucket.paidRevenue = Number((revBucket.paidRevenue + params.amountGhs).toFixed(2));
          periodPaid = Number((periodPaid + params.amountGhs).toFixed(2));
          periodPaidOrders += 1;
        }
        statusPaidCount += 1;
        statusPaidRev += params.amountGhs;
      } else if (params.status === 'deposit_paid') {
        const halfPaid = Number((params.amountGhs * 0.5).toFixed(2));
        const halfDue = Number((params.amountGhs - halfPaid).toFixed(2));
        if (revBucket) {
          revBucket.paidRevenue = Number((revBucket.paidRevenue + halfPaid).toFixed(2));
          revBucket.pendingRevenue = Number((revBucket.pendingRevenue + halfDue).toFixed(2));
          periodPaid = Number((periodPaid + halfPaid).toFixed(2));
          periodPending = Number((periodPending + halfDue).toFixed(2));
          periodPaidOrders += 1;
        }
        statusDepositCount += 1;
        statusDepositRev += params.amountGhs;
      } else {
        if (createdBucket) {
          createdBucket.pendingRevenue = Number(
            (createdBucket.pendingRevenue + params.amountGhs).toFixed(2),
          );
          periodPending = Number((periodPending + params.amountGhs).toFixed(2));
        }
        statusUnpaidCount += 1;
        statusUnpaidRev += params.amountGhs;
      }

      const svc = serviceMap.get(params.serviceName) ?? { orders: 0, revenue: 0 };
      svc.orders += 1;
      if (params.status === 'paid') {
        svc.revenue += params.amountGhs;
      } else if (params.status === 'deposit_paid') {
        svc.revenue += params.amountGhs * 0.5;
      }
      serviceMap.set(params.serviceName, svc);
    };

    for (const inq of inquiries) {
      const code = inq.trackingCode?.trim() || '';
      const track = code ? orderTracksMap[code] : undefined;
      if (code) seenTrackCodes.add(code);

      const parsed = parseOrderMoneyAmount(track?.receiptAmount);
      const amountGhs = parsed && parsed.currency === 'GHS' ? parsed.amount : 0;
      const status = track?.paymentStatus || 'unpaid';
      const createdAtMs = inq.createdAtMs || track?.updatedAtMs || 0;
      const revenueAtMs =
        (status === 'paid' || status === 'deposit_paid') && track?.updatedAtMs
          ? track.updatedAtMs
          : createdAtMs;

      if (!createdAtMs) continue;
      const serviceName = sanitizeReceiptProductName(
        track?.designType || inq.type,
        inq.occasion || 'Custom Design',
      );
      recordOrder({ createdAtMs, revenueAtMs, amountGhs, status, serviceName });
    }

    // Include standalone tracked orders if any aren't tied to an inquiry row
    for (const track of Object.values(orderTracksMap)) {
      if (seenTrackCodes.has(track.trackingCode) || !track.updatedAtMs) continue;
      const parsed = parseOrderMoneyAmount(track.receiptAmount);
      const amountGhs = parsed && parsed.currency === 'GHS' ? parsed.amount : 0;
      const serviceName = sanitizeReceiptProductName(track.designType, 'Custom Design');
      recordOrder({
        createdAtMs: track.updatedAtMs,
        revenueAtMs: track.updatedAtMs,
        amountGhs,
        status: track.paymentStatus || 'unpaid',
        serviceName,
      });
    }

    const statusSlices: StatusSlice[] = [
      { name: 'Paid in full', value: statusPaidCount, revenue: Math.round(statusPaidRev), color: '#1faa59' },
      { name: '50% Deposit', value: statusDepositCount, revenue: Math.round(statusDepositRev), color: '#ffb400' },
      { name: 'Awaiting pay', value: statusUnpaidCount, revenue: Math.round(statusUnpaidRev), color: '#ff3d81' },
    ].filter((s) => s.value > 0);

    const topServices: ServiceBar[] = Array.from(serviceMap.entries())
      .map(([name, info]) => ({
        name,
        shortName: name.length > 16 ? `${name.slice(0, 15)}…` : name,
        revenue: Math.round(info.revenue),
        orders: info.orders,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)
      .slice(0, 5);

    const avgPaidOrder = periodPaidOrders > 0 ? Math.round(periodPaid / periodPaidOrders) : 0;
    const hasActivityInRange = periodOrders > 0 || periodPaid > 0 || periodPending > 0;

    return {
      buckets,
      periodPaid: Math.round(periodPaid),
      periodPending: Math.round(periodPending),
      periodOrders,
      avgPaidOrder,
      hasActivityInRange,
      statusSlices,
      topServices,
      totalTrackedCount: statusPaidCount + statusDepositCount + statusUnpaidCount,
    };
  }, [inquiries, orderTracksMap, range]);

  return (
    <div className="space-y-4">
      {/* Main Revenue & Orders Trend Card */}
      <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h5 className="font-display text-sm sm:text-base font-extrabold text-[#14123a] dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#1faa59] shrink-0" aria-hidden="true" />
              <span>Sales &amp; Order Trends</span>
            </h5>
            <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
              Track paid revenue, pending quotes/deposits, and daily order volume.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Chart date range"
            className="inline-flex items-center rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={range === '7d'}
              onClick={() => setRange('7d')}
              className={`inline-flex items-center gap-1 min-h-[30px] px-3 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                range === '7d'
                  ? 'bg-[#3a36ff] text-white'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              <span>7 Days</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={range === '30d'}
              onClick={() => setRange('30d')}
              className={`inline-flex items-center gap-1 min-h-[30px] px-3 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                range === '30d'
                  ? 'bg-[#3a36ff] text-white'
                  : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
              }`}
            >
              <span>30 Days</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] px-3 py-2">
            <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
              {range === '7d' ? '7d Paid' : '30d Paid'}
            </span>
            <p className="font-display text-base sm:text-lg font-extrabold text-[#17893f] dark:text-[#7ef0a8] tabular-nums">
              GH₵{analytics.periodPaid.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] px-3 py-2">
            <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
              Pending / Due
            </span>
            <p className="font-display text-base sm:text-lg font-extrabold text-[#b87b00] dark:text-[#ffd56b] tabular-nums">
              GH₵{analytics.periodPending.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] px-3 py-2">
            <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
              Orders
            </span>
            <p className="font-display text-base sm:text-lg font-extrabold text-[#3a36ff] dark:text-[#9c99ff] tabular-nums">
              {analytics.periodOrders}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] px-3 py-2">
            <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
              Avg Paid Order
            </span>
            <p className="font-display text-base sm:text-lg font-extrabold text-[#14123a] dark:text-white tabular-nums">
              GH₵{analytics.avgPaidOrder.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="w-full h-[250px] sm:h-[280px]">
          {analytics.hasActivityInRange ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={analytics.buckets}
                margin={{ top: 10, right: 6, left: -12, bottom: 2 }}
              >
                <defs>
                  <linearGradient id="sdPaidArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1faa59" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1faa59" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(123, 120, 168, 0.22)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#7b78a8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={range === '30d' ? 4 : 0}
                />
                <YAxis
                  yAxisId="revenue"
                  tickFormatter={formatGhsShort}
                  tick={{ fill: '#7b78a8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="orders"
                  orientation="right"
                  allowDecimals={false}
                  tick={{ fill: '#7b78a8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip content={<TrendTooltip />} />
                <Bar
                  yAxisId="orders"
                  dataKey="orders"
                  name="Orders"
                  fill="#3a36ff"
                  fillOpacity={0.28}
                  radius={[6, 6, 0, 0]}
                  barSize={range === '7d' ? 24 : 8}
                />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="paidRevenue"
                  name="Paid Revenue"
                  stroke="#1faa59"
                  strokeWidth={2.5}
                  fill="url(#sdPaidArea)"
                />
                <Line
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="pendingRevenue"
                  name="Pending / Deposit"
                  stroke="#ffb400"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full rounded-xl bg-white/70 dark:bg-[#1a1850]/60 border border-dashed border-[#d8d3f5] dark:border-[#2d2a6b] flex flex-col items-center justify-center text-center px-4">
              <p className="font-display text-sm font-bold text-[#14123a] dark:text-white">
                No order activity in the last {range === '7d' ? '7 days' : '30 days'}
              </p>
              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] mt-1">
                Switch to {range === '7d' ? '30 Days' : '7 Days'} or wait for new orders and payments to appear here automatically.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1faa59]" />
            Paid revenue (GH₵)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#ffb400] border-t border-dashed border-[#ffb400]" />
            Pending quotes / balances
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#3a36ff]/40" />
            Daily orders
          </span>
        </div>
      </div>

      {/* Breakdown Row: Payment Mix + Revenue by Service */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3">
          <h5 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
            Payment Status Breakdown
          </h5>
          {analytics.statusSlices.length === 0 ? (
            <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] py-8 text-center">
              No orders recorded yet.
            </p>
          ) : (
            <div className="grid grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr] items-center gap-3">
              <div className="h-[150px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.statusSlices}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={66}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {analytics.statusSlices.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown, name: unknown) => [
                        `${String(val)} order${Number(val) === 1 ? '' : 's'}`,
                        String(name),
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#d8d3f5',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {analytics.statusSlices.map((slice) => {
                  const pct =
                    analytics.totalTrackedCount > 0
                      ? Math.round((slice.value / analytics.totalTrackedCount) * 100)
                      : 0;
                  return (
                    <div key={slice.name} className="space-y-0.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#14123a] dark:text-white truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: slice.color }}
                          />
                          {slice.name}
                        </span>
                        <span className="font-bold text-[#14123a] dark:text-white tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd] pl-4 tabular-nums">
                        {slice.value} order{slice.value === 1 ? '' : 's'}
                        {slice.revenue > 0 ? ` · GH₵${slice.revenue.toLocaleString()}` : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3">
          <h5 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
            Collected Revenue by Service
          </h5>
          {analytics.topServices.length === 0 ? (
            <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] py-8 text-center">
              Revenue by service appears once orders are marked paid or deposit paid.
            </p>
          ) : (
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.topServices}
                  layout="vertical"
                  margin={{ top: 2, right: 16, left: 4, bottom: 2 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="rgba(123, 120, 168, 0.22)"
                  />
                  <XAxis
                    type="number"
                    tickFormatter={formatGhsShort}
                    tick={{ fill: '#7b78a8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={98}
                    tick={{ fill: '#7b78a8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ServiceTooltip />} />
                  <Bar
                    dataKey="revenue"
                    name="Collected GH₵"
                    fill="#ff3d81"
                    radius={[0, 6, 6, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
