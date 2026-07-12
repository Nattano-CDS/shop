import { FormEvent, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { getPersonalizationSettings, savePersonalizationSettings, type PersonalizationSettings } from "../lib/personalization";

const weightLabels: Record<keyof PersonalizationSettings["weights"], string> = {
  relevance: "Relevance score",
  userInterest: "User interest score",
  priceValue: "Price value score",
  popularity: "Popularity score",
  freshness: "Freshness score"
};

export default function AdminPersonalizationPage() {
  const [settings, setSettings] = useState(() => getPersonalizationSettings());
  const [status, setStatus] = useState("");

  const updateWeight = (key: keyof PersonalizationSettings["weights"], value: number) => {
    setSettings((current) => ({
      ...current,
      weights: { ...current.weights, [key]: value }
    }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    savePersonalizationSettings(settings);
    setStatus("บันทึกการตั้งค่า Personalization แล้ว");
  };

  return (
    <AdminLayout>
      <form onSubmit={submit} className="space-y-6 rounded-lg border border-line bg-white p-5">
        <div>
          <h2 className="text-xl font-black text-ink">Personalized ranking settings</h2>
          <p className="mt-1 text-sm text-muted">ควบคุมวิธีเรียงสินค้าและการเก็บ anonymous behavior สำหรับคำแนะนำบน PricePing</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex items-center gap-3 rounded border border-line p-3">
            <input type="checkbox" checked={settings.enabled} onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })} />
            <span>
              <span className="block font-semibold text-ink">เปิด Personalized ranking</span>
              <span className="text-sm text-muted">ปิดแล้วหน้าเว็บจะใช้ fallback ranking เท่านั้น</span>
            </span>
          </label>
          <label className="flex items-center gap-3 rounded border border-line p-3">
            <input type="checkbox" checked={settings.anonymousTrackingEnabled} onChange={(event) => setSettings({ ...settings, anonymousTrackingEnabled: event.target.checked })} />
            <span>
              <span className="block font-semibold text-ink">เปิด anonymous tracking</span>
              <span className="text-sm text-muted">ยังต้องมี cookie consent ก่อนเก็บ event ของ guest</span>
            </span>
          </label>
          <div>
            <label className="label">Default ranking fallback</label>
            <select className="field" value={settings.defaultRankingFallback} onChange={(event) => setSettings({ ...settings, defaultRankingFallback: event.target.value as PersonalizationSettings["defaultRankingFallback"] })}>
              <option value="lowest">ราคาต่ำสุด</option>
              <option value="newest">สินค้าใหม่ล่าสุด</option>
              <option value="popular">สินค้ายอดนิยม</option>
            </select>
          </div>
          <div>
            <label className="label">Maximum boost by platform</label>
            <input className="field" type="number" min="0" max="1" step="0.05" value={settings.maxPlatformBoost} onChange={(event) => setSettings({ ...settings, maxPlatformBoost: Number(event.target.value) })} />
          </div>
          <div>
            <label className="label">Maximum boost by commission</label>
            <input className="field" type="number" min="0" max="1" step="0.05" value={settings.maxCommissionBoost} onChange={(event) => setSettings({ ...settings, maxCommissionBoost: Number(event.target.value) })} />
            <p className="mt-1 text-xs text-muted">MVP ยังไม่มี commission data และจะไม่ให้ commission override user relevance</p>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-lg font-bold text-ink">Ranking formula weights</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {(Object.keys(settings.weights) as Array<keyof PersonalizationSettings["weights"]>).map((key) => (
              <div key={key}>
                <label className="label">{weightLabels[key]} ({settings.weights[key].toFixed(2)})</label>
                <input className="w-full" type="range" min="0" max="1" step="0.05" value={settings.weights[key]} onChange={(event) => updateWeight(key, Number(event.target.value))} />
              </div>
            ))}
          </div>
        </div>

        {status ? <p className="rounded bg-emerald-50 px-3 py-2 text-sm font-semibold text-secondary">{status}</p> : null}
        <button type="submit" className="btn-primary">บันทึกการตั้งค่า</button>
      </form>
    </AdminLayout>
  );
}
