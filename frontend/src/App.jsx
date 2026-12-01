
import React, { useState } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API = "http://127.0.0.1:8000";

function cleanText(value = "") {
  return String(value)
    .replace(/âCustomers/g, "Customers")
    .replace(/monthâtoâmonth/g, "month-to-month")
    .replace(/â†’/g, "->")
    .replace(/Â·/g, "|")
    .replace(/â¯/g, " ")
    .replace(/\u00A0/g, " ");
}

function MonthlyRevenueChart({ analytics }) {
  const monthlyData = (Array.isArray(analytics?.monthly_trend)
    ? analytics.monthly_trend
    : [])
    .map((item) => {
      const monthMatch = typeof item?.month === "string"
        ? item.month.match(/^(\d{4})-(0[1-9]|1[0-2])(?:$|[-T ])/)
        : null;
      const revenue = typeof item?.revenue === "number"
        ? item.revenue
        : typeof item?.revenue === "string" && item.revenue.trim()
          ? Number(item.revenue)
          : NaN;

      if (!monthMatch || monthMatch[1] !== "2026" || !Number.isFinite(revenue)) {
        return null;
      }

      return {
        month: `${monthMatch[1]}-${monthMatch[2]}`,
        monthNumber: Number(monthMatch[2]),
        revenue,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.monthNumber - b.monthNumber);

  const extrema = analytics?.monthly_extrema || {};
  const highestMonth = typeof extrema.maximum?.month === "string"
    ? extrema.maximum.month.slice(0, 7)
    : null;
  const lowestMonth = typeof extrema.minimum?.month === "string"
    ? extrema.minimum.month.slice(0, 7)
    : null;
  const minimumRevenue = Math.min(0, ...monthlyData.map((item) => item.revenue));
  const maximumRevenue = Math.max(0, ...monthlyData.map((item) => item.revenue));
  const range = maximumRevenue - minimumRevenue;
  const padding = range > 0 ? range * 0.12 : 1;
  const axisMinimum = minimumRevenue < 0 ? minimumRevenue - padding : 0;
  const axisMaximum = maximumRevenue > 0 ? maximumRevenue + padding : 1;
  const axisRange = axisMaximum - axisMinimum;
  const zeroPosition = ((0 - axisMinimum) / axisRange) * 100;
  const ticks = Array.from(
    { length: 5 },
    (_, index) => axisMaximum - (axisRange * index) / 4
  );
  const compactNumber = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const fullNumber = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  });
  const monthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "UTC",
  });
  const shortMonthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  });

  return (
    <div className="monthly-chart">
      <div className="monthly-chart-heading">
        <div>
          <h3>Monthly Sales Revenue — 2026</h3>
          <p>Revenue (units)</p>
        </div>
        <div className="monthly-chart-legend" aria-label="Chart legend">
          <span><i className="monthly-chart-swatch" />Revenue</span>
          {monthlyData.some((item) => item.month === highestMonth) && (
            <span><i className="monthly-chart-swatch is-high" />Highest</span>
          )}
          {monthlyData.some((item) => item.month === lowestMonth) && (
            <span><i className="monthly-chart-swatch is-low" />Lowest</span>
          )}
        </div>
      </div>

      {monthlyData.length ? (
        <div className="monthly-chart-layout">
          <span className="monthly-chart-axis-title">Revenue</span>
          <div className="monthly-chart-y-axis" aria-hidden="true">
            {ticks.map((tick, index) => (
              <span key={index}>{compactNumber.format(tick)}</span>
            ))}
          </div>
          <div className="monthly-chart-main">
            <div className="monthly-chart-plot">
              <div className="monthly-chart-grid" aria-hidden="true">
                {ticks.map((tick, index) => (
                  <span key={index} style={{ top: `${index * 25}%` }} />
                ))}
              </div>
              <div
                className="monthly-chart-columns"
                style={{
                  gridTemplateColumns: `repeat(${monthlyData.length}, minmax(0, 1fr))`,
                }}
                role="img"
                aria-label={`Monthly revenue for 2026: ${monthlyData
                  .map((item) => `${item.month}, ${fullNumber.format(item.revenue)} revenue units`)
                  .join("; ")}`}
              >
                {monthlyData.map((item) => {
                  const valuePosition =
                    ((item.revenue - axisMinimum) / axisRange) * 100;
                  const barBottom = Math.min(valuePosition, zeroPosition);
                  const barHeight = Math.abs(valuePosition - zeroPosition);
                  const isHighest = item.month === highestMonth;
                  const isLowest = item.month === lowestMonth;
                  const monthDate = new Date(Date.UTC(2026, item.monthNumber - 1, 1));
                  const monthName = monthFormatter.format(monthDate);
                  const monthShort = shortMonthFormatter.format(monthDate);
                  const labelPosition = item.revenue < 0
                    ? zeroPosition
                    : valuePosition;

                  return (
                    <div
                      className={`monthly-chart-column${isHighest ? " is-high" : ""}${isLowest ? " is-low" : ""}`}
                      key={item.month}
                    >
                      <span
                        className="monthly-chart-value"
                        style={{ bottom: `calc(${labelPosition}% + 5px)` }}
                        title={`${monthName} 2026: ${fullNumber.format(item.revenue)} revenue units`}
                      >
                        {compactNumber.format(item.revenue)}
                      </span>
                      <span
                        className="monthly-chart-bar"
                        style={{
                          bottom: `${barBottom}%`,
                          height: `${barHeight}%`,
                        }}
                        title={`${monthName} 2026: ${fullNumber.format(item.revenue)} revenue units`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
            <div
              className="monthly-chart-months"
              style={{
                gridTemplateColumns: `repeat(${monthlyData.length}, minmax(0, 1fr))`,
              }}
            >
              {monthlyData.map((item) => {
                const monthDate = new Date(Date.UTC(2026, item.monthNumber - 1, 1));
                const monthName = monthFormatter.format(monthDate);

                return (
                  <span className="monthly-chart-month" key={item.month} title={`${monthName} 2026`}>
                    {shortMonthFormatter.format(monthDate)}
                  </span>
                );
              })}
            </div>
            <span className="monthly-chart-x-axis-title">Month</span>
          </div>
        </div>
      ) : (
        <p className="monthly-chart-empty">
          No monthly revenue data available for 2026.
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function ask(e) {
    e.preventDefault();
    if (!q.trim()) return;

    setBusy(true);
    setMsg("");
    setData(null);

    try {
      const response = await axios.post(`${API}/api/query`, {
        question: q
      });
      setData(response.data);
    } catch (error) {
      setMsg(error.response?.data?.detail || error.message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    setMsg("Uploading and indexing document...");

    try {
      const response = await axios.post(
        `${API}/api/upload`,
        formData
      );
      setMsg(
        `Successfully indexed ${response.data.chunks} chunks from ${response.data.filename}`
      );
    } catch (error) {
      setMsg(error.response?.data?.detail || error.message);
    }

    e.target.value = "";
  }

  const samples = [
    "What is the return policy?",
    "How many customers are there?",
    "Show monthly sales trend",
    "According to the refund policy, how many customers are in the database, and what is the monthly sales trend?"
  ];

  return (
    <main>
      <header>
        <small>TECHNOVA | ENTERPRISE INTELLIGENCE</small>
        <h1>
          Ask your data.
          <br />
          <span>Trust the evidence.</span>
        </h1>
        <p>
          Natural-language access to enterprise documents,
          PostgreSQL and analytics.
        </p>
      </header>

      <section>
        <h2>Ask a question</h2>

        <form onSubmit={ask}>
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask a question about your documents or business data..."
          />

          <button type="submit" disabled={busy}>
            {busy ? "Processing..." : "Run query ->"}
          </button>
        </form>

        <div className="samples">
          {samples.map((sample) => (
            <button
              className="secondary"
              key={sample}
              type="button"
              onClick={() => setQ(sample)}
            >
              {sample}
            </button>
          ))}
        </div>

        <label className="upload">
          Upload PDF / DOCX / TXT / CSV
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md,.csv"
            onChange={upload}
          />
        </label>

        {msg && <p className="message">{msg}</p>}
      </section>

      {data && (
        <>
          <section>
            <div className="result-meta">
              <span>ROUTE: {data.route}</span>
              <span>LATENCY: {data.latency_seconds}s</span>
              <span>VERIFICATION: {data.verification?.status || "N/A"}</span>
            </div>

            <h2>Generated answer</h2>
            <div className="answer">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {cleanText(data.answer)}
              </ReactMarkdown>
            </div>

            <p className="disclaimer">
              Verification uses a heuristic and does not guarantee
              factual correctness. Review the supporting evidence.
            </p>
          </section>

          <section>
            <h2>Evidence sources</h2>

            {data.evidence?.length ? (
              data.evidence.map((item, index) => (
                <article key={index}>
                  <b>{item.type} | {item.source}</b>
                  <pre>
                    {typeof item.content === "string"
                      ? item.content
                      : JSON.stringify(item.content, null, 2)}
                  </pre>
                </article>
              ))
            ) : (
              <p>No evidence items returned.</p>
            )}
          </section>

          {data.sql && (
            <section>
              <h2>PostgreSQL / SQL output</h2>
              <pre>{JSON.stringify(data.sql, null, 2)}</pre>
            </section>
          )}

          {data.analytics && (
            <section>
              <h2>Analytics output</h2>
              <MonthlyRevenueChart analytics={data.analytics} />
              <pre>{JSON.stringify(data.analytics, null, 2)}</pre>
            </section>
          )}

          {data.module_errors?.length > 0 && (
            <section>
              <h2>Module warnings</h2>
              {data.module_errors.map((error, index) => (
                <p className="warning" key={index}>{String(error)}</p>
              ))}
            </section>
          )}
        </>
      )}

      <footer>
        Academic project demo | TechNova dataset is synthetic.
      </footer>
    </main>
  );
}
