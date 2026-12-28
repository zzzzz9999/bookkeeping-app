"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";

type Category = {
  id: string;
  name: string;
  color: string;
  icon: string | null;
};

type Transaction = {
  id: string;
  title: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  note: string | null;
  occurredAt: string;
  categoryId: string;
  category: Category;
};

type DashboardData = {
  summary: {
    income: number;
    expenses: number;
    balance: number;
    transactionCount: number;
  };
  categories: Category[];
  transactions: Transaction[];
  monthlyByCategory: { categoryId: string; name: string; color: string; total: number }[];
  trendMonths: { month: string; income: number; expense: number }[];
};

const CHART = {
  income: "#52c41a",
  expense: "#ff4d4f",
  grid: "#f0f0f0",
  axis: "rgba(0, 0, 0, 0.45)",
  text: "rgba(0, 0, 0, 0.65)",
};

const tooltipStyle = {
  borderRadius: 8,
  border: "1px solid #f0f0f0",
  boxShadow: "0 6px 16px 0 rgba(0, 0, 0, 0.08)",
  fontSize: 12,
  padding: "8px 12px",
} as const;

const money = (value: number) =>
  value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const compactMoney = (value: number) =>
  Math.abs(value) >= 10000 ? `${(value / 10000).toFixed(1)}万` : value.toLocaleString("zh-CN");

export function BookkeepingDashboard({ data, userName }: { data: DashboardData; userName: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "EXPENSE",
    note: "",
    occurredAt: format(new Date(), "yyyy-MM-dd"),
    categoryId: data.categories[0]?.id ?? "",
  });
  const [error, setError] = useState<string | null>(null);

  const recent = useMemo(() => data.transactions.slice(0, 10), [data.transactions]);
  const categoryTotal = useMemo(
    () => data.monthlyByCategory.reduce((sum, item) => sum + item.total, 0),
    [data.monthlyByCategory],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "提交失败" }));
      setError(body.error || "提交失败");
      return;
    }

    setForm((prev) => ({ ...prev, title: "", amount: "", note: "" }));
    startTransition(() => router.refresh());
  };

  const removeTx = async (id: string) => {
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    startTransition(() => router.refresh());
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const currentMonth = format(new Date(), "yyyy 年 M 月");

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              账
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-text">记账系统</h1>
              <p className="text-xs text-text-secondary">
                <span className="sm:hidden">你好，{userName}</span>
                <span className="hidden sm:inline">你好，{userName}。现在看到的是你自己的账本。</span>
              </p>
            </div>
          </div>
          <button onClick={logout} className="btn btn-default shrink-0">
            退出登录
          </button>
        </div>
      </header>

      <main className="page">
        <section className="grid-24" aria-label="本月概览">
          <Stat title="本月收入" value={money(data.summary.income)} currency dot={CHART.income} />
          <Stat title="本月支出" value={money(data.summary.expenses)} currency dot={CHART.expense} />
          <Stat
            title="本月结余"
            value={`${data.summary.balance < 0 ? "-" : ""}${money(Math.abs(data.summary.balance))}`}
            currency
            dot="#1677ff"
          />
          <Stat title="本月笔数" value={`${data.summary.transactionCount}`} unit="笔" dot="rgba(0, 0, 0, 0.25)" />
        </section>

        <section className="grid-24">
          <article className="card bk-span-24 lg:bk-span-10">
            <div className="card-header">
              <h2 className="card-title">新增流水</h2>
            </div>
            <div className="card-body">
              <form className="flex flex-col gap-4" onSubmit={submit}>
                <div className="segmented" role="radiogroup" aria-label="类型">
                  <label>
                    <input
                      type="radio"
                      name="tx-type"
                      value="EXPENSE"
                      checked={form.type === "EXPENSE"}
                      onChange={() => setForm({ ...form, type: "EXPENSE" })}
                    />
                    支出
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="tx-type"
                      value="INCOME"
                      checked={form.type === "INCOME"}
                      onChange={() => setForm({ ...form, type: "INCOME" })}
                    />
                    收入
                  </label>
                </div>

                <div className="form-grid form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="tx-title">
                      标题
                    </label>
                    <input
                      id="tx-title"
                      className="input"
                      placeholder="如：午餐"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="tx-amount">
                      金额
                    </label>
                    <input
                      id="tx-amount"
                      className="input num"
                      placeholder="0.00"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="tx-category">
                      分类
                    </label>
                    <select
                      id="tx-category"
                      className="input"
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    >
                      {data.categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.icon || "🧾"} {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="tx-date">
                      日期
                    </label>
                    <input
                      id="tx-date"
                      className="input num"
                      type="date"
                      value={form.occurredAt}
                      onChange={(e) => setForm({ ...form, occurredAt: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="tx-note">
                    备注 <span className="text-text-tertiary">（可选）</span>
                  </label>
                  <textarea
                    id="tx-note"
                    className="input"
                    placeholder="补充说明"
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                  />
                </div>

                {error && (
                  <p className="alert-error" role="alert">
                    {error}
                  </p>
                )}

                <button disabled={isPending} className="btn btn-primary btn-lg w-full" type="submit">
                  {isPending ? "提交中..." : "保存流水"}
                </button>
              </form>
            </div>
          </article>

          <article className="card bk-span-24 lg:bk-span-14">
            <div className="card-header">
              <h2 className="card-title">支出分类（本月）</h2>
              <span className="card-extra">{currentMonth}</span>
            </div>
            <div className="card-body">
              {data.monthlyByCategory.length === 0 ? (
                <p className="empty">暂无支出数据</p>
              ) : !mounted ? (
                <div className="chart chart-skeleton" />
              ) : (
                <div className="donut-layout">
                  <div className="chart relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.monthlyByCategory}
                          dataKey="total"
                          nameKey="name"
                          innerRadius="62%"
                          outerRadius="88%"
                          paddingAngle={2}
                          stroke="#ffffff"
                          strokeWidth={2}
                        >
                          {data.monthlyByCategory.map((entry) => (
                            <Cell key={entry.categoryId} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `¥ ${money(Number(value ?? 0))}`} contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <span className="text-xs text-text-secondary">本月支出</span>
                      <span className="num text-lg font-semibold text-text">¥ {money(categoryTotal)}</span>
                    </div>
                  </div>
                  <ul className="legend">
                    {data.monthlyByCategory.map((entry) => (
                      <li key={entry.categoryId} className="legend-row">
                        <span className="legend-swatch" style={{ background: entry.color }} aria-hidden="true" />
                        <span className="truncate text-text">{entry.name}</span>
                        <span className="num text-text-secondary">¥ {money(entry.total)}</span>
                        <span className="num text-right text-text-tertiary">
                          {categoryTotal > 0 ? `${Math.round((entry.total / categoryTotal) * 100)}%` : "0%"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">近 6 个月收支趋势</h2>
          </div>
          <div className="card-body">
            {!mounted ? (
              <div className="chart chart-skeleton" />
            ) : (
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.trendMonths} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={{ stroke: CHART.grid }}
                      tick={{ fill: CHART.axis, fontSize: 12 }}
                      tickFormatter={(value: string) => `${Number(String(value).slice(5))}月`}
                      dy={4}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={48}
                      tick={{ fill: CHART.axis, fontSize: 12 }}
                      tickFormatter={(value: number) => compactMoney(value)}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(0, 0, 0, 0.03)" }}
                      formatter={(value) => `¥ ${money(Number(value ?? 0))}`}
                      contentStyle={tooltipStyle}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: 12, color: CHART.text, paddingTop: 8 }}
                    />
                    <Bar dataKey="income" fill={CHART.income} name="收入" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="expense" fill={CHART.expense} name="支出" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">最近 10 笔流水</h2>
            {recent.length > 0 && <span className="card-extra">共 {recent.length} 笔</span>}
          </div>
          {recent.length === 0 ? (
            <p className="empty">暂无流水，先新增一笔吧。</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>标题</th>
                      <th>分类</th>
                      <th>类型</th>
                      <th className="right">金额</th>
                      <th className="right">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((tx) => (
                      <tr key={tx.id}>
                        <td className="num whitespace-nowrap text-text-secondary">
                          {format(new Date(tx.occurredAt), "yyyy-MM-dd")}
                        </td>
                        <td>
                          <div className="font-medium">{tx.title}</div>
                          {tx.note && <div className="text-xs text-text-tertiary">{tx.note}</div>}
                        </td>
                        <td className="whitespace-nowrap">
                          <span className="mr-2" aria-hidden="true">
                            {tx.category.icon || "🧾"}
                          </span>
                          {tx.category.name}
                        </td>
                        <td>
                          <span className={`tag ${tx.type === "INCOME" ? "tag-success" : "tag-error"}`}>
                            {tx.type === "INCOME" ? "收入" : "支出"}
                          </span>
                        </td>
                        <td
                          className={`num right whitespace-nowrap font-medium ${
                            tx.type === "INCOME" ? "text-success" : "text-text"
                          }`}
                        >
                          {tx.type === "INCOME" ? "+" : "-"}¥ {money(tx.amount)}
                        </td>
                        <td className="right">
                          <button className="btn btn-text-danger" onClick={() => removeTx(tx.id)}>
                            删除
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="tx-list">
                {recent.map((tx) => (
                  <li key={tx.id} className="tx-item">
                    <span className="tx-icon" aria-hidden="true">
                      {tx.category.icon || "🧾"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-text">{tx.title}</div>
                      <div className="truncate text-xs text-text-tertiary">
                        {tx.category.name} · {format(new Date(tx.occurredAt), "MM-dd")}
                        {tx.note ? ` · ${tx.note}` : ""}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`num whitespace-nowrap font-medium ${
                          tx.type === "INCOME" ? "text-success" : "text-text"
                        }`}
                      >
                        {tx.type === "INCOME" ? "+" : "-"}¥ {money(tx.amount)}
                      </span>
                      <button className="btn btn-text-danger" onClick={() => removeTx(tx.id)}>
                        删除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </>
  );
}

function Stat({
  title,
  value,
  currency,
  unit,
  dot,
}: {
  title: string;
  value: string;
  currency?: boolean;
  unit?: string;
  dot: string;
}) {
  return (
    <article className="card stat bk-span-12 lg:bk-span-6">
      <p className="stat-label">
        <span className="stat-dot" style={{ background: dot }} aria-hidden="true" />
        {title}
      </p>
      <p className="stat-value num">
        {currency && <span className="currency">¥</span>}
        {value}
        {unit && <span className="currency ml-1">{unit}</span>}
      </p>
    </article>
  );
}
