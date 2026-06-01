import React from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BarChart3, Home, MapPin, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { getModelSummary, predictPrice } from './api';
import './styles.css';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
});

function StatCard({ icon: Icon, label, value, helper }) {
  return (
    <section className="stat-card">
      <div className="stat-icon"><Icon size={20} /></div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <span>{helper}</span>
      </div>
    </section>
  );
}

function App() {
  const [summary, setSummary] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [prediction, setPrediction] = React.useState(null);
  const [form, setForm] = React.useState({
    houseSize: 1800,
    bed: 3,
    bath: 2,
    acreLot: 0.15,
    status: 'for_sale',
    city: 'Ponce',
    state: 'Puerto Rico'
  });

  React.useEffect(() => {
    getModelSummary()
      .then((data) => {
        setSummary(data);
        setForm((current) => ({
          ...current,
          status: data.options.statuses[0] || current.status,
          city: data.options.cities[0] || current.city,
          state: data.options.states[0] || current.state
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setPrediction(null);
    try {
      const result = await predictPrice(form);
      setPrediction(result);
    } catch (err) {
      setError(err.message);
    }
  };

  const areaChartData = React.useMemo(() => {
    if (!summary?.charts?.areaVsPrice) return [];
    const base = summary.charts.areaVsPrice.map((item) => ({ ...item, type: 'Dataset' }));
    if (!prediction) return base;
    return [
      ...base,
      {
        area: Number(form.houseSize),
        price: prediction.price,
        bed: Number(form.bed),
        city: form.city,
        state: form.state,
        type: 'Your prediction'
      }
    ];
  }, [form, prediction, summary]);

  const bedroomChartData = React.useMemo(
    () => {
      if (!summary?.charts?.averageByBedrooms) return [];
      return (
      summary.charts.averageByBedrooms.map((item) => ({
        ...item,
        active: Number(item.bed) === Math.min(8, Math.max(0, Math.round(Number(form.bed))))
      }))
      );
    },
    [form.bed, summary]
  );

  const activeSignals = React.useMemo(
    () => [
      { label: 'House size', value: `${Number(form.houseSize).toLocaleString('en-US')} sq ft` },
      { label: 'Bedrooms', value: `${form.bed}` },
      { label: 'Bathrooms', value: `${form.bath}` },
      { label: 'Lot size', value: `${form.acreLot} acre` },
      { label: 'Location', value: `${form.city}, ${form.state}` },
      { label: 'Status', value: form.status.replaceAll('_', ' ') }
    ],
    [form]
  );
  const displayedFeatureSignals = prediction?.featureContributions?.length
    ? prediction.featureContributions
    : summary?.featureImportance || [];
  const maxFeatureImpact = displayedFeatureSignals[0]?.impact || 1;

  if (loading) {
    return <main className="loading">Loading trained model...</main>;
  }

  if (!summary) {
    return (
      <main className="loading">
        <strong>Model not found</strong>
        <span>Run <code>npm run train</code> first, then restart the server.</span>
        {error && <em>{error}</em>}
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Home size={26} />
          <div>
            <strong>PriceIQ</strong>
            <span>Linear Regression Lab</span>
          </div>
        </div>
        <nav>
          <a href="#predict">Predict</a>
          <a href="#metrics">Metrics</a>
          <a href="#visuals">Visuals</a>
          <a href="#features">Features</a>
        </nav>
      </aside>

      <section className="workspace">
        <header className="hero">
          <div>
            <span className="eyebrow">House Price Prediction</span>
            <h1>Estimate property prices from area, rooms, and location.</h1>
            <p>
              Trained with preprocessing, outlier removal, important feature encoding, and Linear Regression on your realtor dataset.
            </p>
          </div>
          <div className="hero-panel">
            <MapPin size={24} />
            <span>Dataset rows after cleaning</span>
            <strong>{summary.preprocessing.finalCount.toLocaleString('en-US')}</strong>
          </div>
        </header>

        <section id="metrics" className="stats-grid">
          <StatCard
            icon={TrendingUp}
            label="MAE"
            value={currency.format(summary.metrics.mae)}
            helper="Average absolute prediction miss"
          />
          <StatCard
            icon={Activity}
            label="RMSE"
            value={currency.format(summary.metrics.rmse)}
            helper="Penalizes bigger errors more strongly"
          />
          <StatCard
            icon={BarChart3}
            label="Outliers removed"
            value={summary.preprocessing.outliersRemoved.toLocaleString('en-US')}
            helper="Based on 1st and 99th percentile bounds"
          />
        </section>

        <section id="predict" className="content-grid">
          <form className="predict-panel" onSubmit={submit}>
            <div className="section-heading">
              <span>Prediction</span>
              <h2>Enter property details</h2>
            </div>

            <label>
              House size (sq ft)
              <input type="number" min="100" value={form.houseSize} onChange={(e) => setForm({ ...form, houseSize: Number(e.target.value) })} />
            </label>
            <div className="two-columns">
              <label>
                Bedrooms
                <input type="number" min="0" value={form.bed} onChange={(e) => setForm({ ...form, bed: Number(e.target.value) })} />
              </label>
              <label>
                Bathrooms
                <input type="number" min="0" step="0.5" value={form.bath} onChange={(e) => setForm({ ...form, bath: Number(e.target.value) })} />
              </label>
            </div>
            <label>
              Acre lot
              <input type="number" min="0" step="0.01" value={form.acreLot} onChange={(e) => setForm({ ...form, acreLot: Number(e.target.value) })} />
            </label>
            <div className="two-columns">
              <label>
                State
                <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
                  {summary.options.states.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label>
                City
                <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                  {summary.options.cities.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            </div>
            <label>
              Status
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {summary.options.statuses.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <button type="submit">Predict Price</button>
            {error && <p className="error">{error}</p>}
          </form>

          <section className="result-panel">
            <span>Estimated value</span>
            <strong>{prediction ? prediction.formattedPrice : currency.format(0)}</strong>
            <p>
              MAE means predictions are off by about {currency.format(summary.metrics.mae)} on average. RMSE is {currency.format(summary.metrics.rmse)}, so larger misses are measured more strictly.
            </p>
            <div className="preprocess-list">
              <div><b>Missing values</b><span>Filled with medians and common locations</span></div>
              <div><b>Outliers</b><span>Removed extreme prices and house sizes</span></div>
              <div><b>Features</b><span>Area, bedrooms, bathrooms, acre lot, city, state, status</span></div>
            </div>
          </section>
        </section>

        <section id="visuals" className="charts-grid">
          <section className="chart-panel">
            <div className="section-heading">
              <span>Visualization</span>
              <h2>Area vs price</h2>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="area" name="Area" unit=" sq ft" />
                <YAxis dataKey="price" name="Price" tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  formatter={(value, name) => name === 'price' ? currency.format(value) : value}
                  labelFormatter={() => ''}
                />
                <Scatter data={areaChartData.filter((item) => item.type === 'Dataset')} fill="#2563eb" name="Dataset" />
                <Scatter data={areaChartData.filter((item) => item.type === 'Your prediction')} fill="#ef4444" name="Your prediction" />
              </ScatterChart>
            </ResponsiveContainer>
            <p className="chart-note">
              {prediction ? 'Red point shows your latest predicted property.' : 'Submit a prediction to place your property on this chart.'}
            </p>
          </section>

          <section className="chart-panel">
            <div className="section-heading">
              <span>Relationship</span>
              <h2>Average price by bedrooms</h2>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={bedroomChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="bed" />
                <YAxis tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                <Tooltip formatter={(value) => currency.format(value)} />
                <Bar dataKey="averagePrice" radius={[6, 6, 0, 0]}>
                  {bedroomChartData.map((item) => (
                    <Cell key={item.bed} fill={item.active ? '#ef4444' : '#14b8a6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="chart-note">Selected bedrooms are highlighted in red.</p>
          </section>
        </section>

        <section id="features" className="feature-panel">
          <div className="section-heading">
            <span>{prediction ? 'Prediction signals' : 'Feature selection'}</span>
            <h2>{prediction ? 'Signals for this property' : 'Top model signals'}</h2>
          </div>
          <div className="active-signals">
            {activeSignals.map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
          <div className="feature-list">
            {displayedFeatureSignals.map((item) => (
              <div key={item.name}>
                <span>{item.name}</span>
                <meter min="0" max={maxFeatureImpact} value={item.impact} />
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
