import { useCallback, useEffect, useState } from "react";

type CountRow = { label: string; visitors: number };
type PageRow = { path: string; views: number; visitors: number };
type DailyRow = { date: string; visitors: number };
type RecentVisit = {
  path: string;
  referrer: string;
  device_type: string;
  country_code?: string | null;
  created_at: string;
};

type AnalyticsData = {
  summary: { page_views?: number; unique_visitors?: number; visitors_today?: number; visitors_7_days?: number };
  daily: DailyRow[];
  pages: PageRow[];
  referrers: CountRow[];
  devices: CountRow[];
  countries: CountRow[];
  recent: RecentVisit[];
};

const emptyAnalytics: AnalyticsData = {
  summary: {},
  daily: [],
  pages: [],
  referrers: [],
  devices: [],
  countries: [],
  recent: [],
};

const formatPath = (path: string) => {
  if (path === "/" || path === "/#home") return "Home";
  if (path.includes("#design-story-")) return `Story · ${path.split("#design-story-")[1]?.replace(/-/g, " ")}`;
  if (path.includes("#movie-")) return "Creator · Film detail";
  return path.replace(/^\/#?/, "").replace(/-/g, " ") || "Home";
};

export function CmsAnalytics({ adminKey }: { adminKey: string }) {
  const [data, setData] = useState<AnalyticsData>(emptyAnalytics);
  const [status, setStatus] = useState("Loading visitor data...");
  const [isLoading, setIsLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setStatus("Loading visitor data...");
    try {
      const response = await fetch("/api/admin/analytics", {
        headers: { Authorization: `Bearer ${adminKey}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load visitor data.");
      setData({ ...emptyAnalytics, ...result });
      setStatus(`Updated ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date())}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not load visitor data.");
    } finally {
      setIsLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const maxDaily = Math.max(1, ...data.daily.map((item) => Number(item.visitors)));

  return (
    <section className="cmsAnalytics" aria-labelledby="visitor-dashboard-title">
      <header className="cmsCollectionHeading cmsAnalyticsHeading">
        <div>
          <p className="kicker">Private analytics</p>
          <h2 id="visitor-dashboard-title">Visitor dashboard</h2>
          <p>Anonymous sessions only. Full IP addresses and raw browser identifiers are not stored.</p>
        </div>
        <button type="button" onClick={() => void loadAnalytics()} disabled={isLoading}>
          {isLoading ? "Refreshing..." : "Refresh data"}
        </button>
      </header>

      <div className="cmsAnalyticsStats">
        <article><span>Today</span><strong>{data.summary.visitors_today ?? 0}</strong><small>unique visitors</small></article>
        <article><span>Last 7 days</span><strong>{data.summary.visitors_7_days ?? 0}</strong><small>unique visitors</small></article>
        <article><span>All time</span><strong>{data.summary.unique_visitors ?? 0}</strong><small>unique visitors</small></article>
        <article><span>Page views</span><strong>{data.summary.page_views ?? 0}</strong><small>deduplicated</small></article>
      </div>

      <div className="cmsAnalyticsGrid">
        <article className="cmsAnalyticsPanel cmsTrafficPanel">
          <div><h3>Last 14 days</h3><small>{status}</small></div>
          <div className="cmsTrafficChart" aria-label="Visitors during the last 14 days">
            {data.daily.map((item) => (
              <div key={item.date} title={`${item.date}: ${item.visitors} visitors`}>
                <span style={{ height: `${Math.max(4, (Number(item.visitors) / maxDaily) * 100)}%` }} />
                <small>{new Date(`${item.date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric" })}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="cmsAnalyticsPanel">
          <h3>Popular pages · 30 days</h3>
          <div className="cmsAnalyticsList">
            {data.pages.map((item) => <div key={item.path}><span>{formatPath(item.path)}</span><strong>{item.views}</strong></div>)}
            {!data.pages.length ? <p>No visits recorded yet.</p> : null}
          </div>
        </article>

        <article className="cmsAnalyticsPanel">
          <h3>Traffic sources · 30 days</h3>
          <div className="cmsAnalyticsList">
            {data.referrers.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.visitors}</strong></div>)}
            {!data.referrers.length ? <p>No referrer data yet.</p> : null}
          </div>
        </article>

        <article className="cmsAnalyticsPanel">
          <h3>Devices · 30 days</h3>
          <div className="cmsAnalyticsList">
            {data.devices.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.visitors}</strong></div>)}
            {!data.devices.length ? <p>No device data yet.</p> : null}
          </div>
        </article>

        <article className="cmsAnalyticsPanel">
          <h3>Countries · 30 days</h3>
          <div className="cmsAnalyticsList">
            {data.countries.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.visitors}</strong></div>)}
            {!data.countries.length ? <p>Country data appears when the hosting proxy provides it.</p> : null}
          </div>
        </article>

        <article className="cmsAnalyticsPanel cmsRecentPanel">
          <h3>Recent visits</h3>
          <div className="cmsRecentVisits">
            {data.recent.map((visit, index) => (
              <div key={`${visit.created_at}-${visit.path}-${index}`}>
                <span><strong>{formatPath(visit.path)}</strong><small>{visit.referrer} · {visit.device_type}{visit.country_code ? ` · ${visit.country_code}` : ""}</small></span>
                <time dateTime={visit.created_at}>{new Date(visit.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time>
              </div>
            ))}
            {!data.recent.length ? <p>No visits recorded yet. New visits will appear here after deployment.</p> : null}
          </div>
        </article>
      </div>
    </section>
  );
}
