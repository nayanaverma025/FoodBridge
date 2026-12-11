import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Loader2, Sparkles } from 'lucide-react';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { generateImpactInsights } from '../services/apiService';
import type { ImpactInsightResult } from '../types';

const CHART_COLORS = ['#166534', '#10B981', '#FACC15', '#0EA5E9', '#64748B', '#F97316'];

export const ImpactAnalyticsPage: React.FC = () => {
  const { donations, impactRecords } = useFoodBridge();
  const { showToast } = useToast();

  const [insight, setInsight] = useState<ImpactInsightResult | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  const liveImpact = impactRecords.filter((r) => !r.isSample);
  const sampleImpact = impactRecords.filter((r) => r.isSample);

  const totalKg = impactRecords.reduce((s, r) => s + r.quantityKg, 0);
  const totalMeals = impactRecords.reduce((s, r) => s + r.estimatedMeals, 0);
  const totalCo2 = impactRecords.reduce((s, r) => s + r.estimatedCo2Kg, 0);

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of impactRecords) {
      map[r.category] = (map[r.category] || 0) + r.quantityKg;
    }
    return Object.entries(map).map(([category, kg]) => ({
      category,
      kg: Number(kg.toFixed(1)),
    }));
  }, [impactRecords]);

  const statusData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of donations) {
      map[d.status] = (map[d.status] || 0) + 1;
    }
    return Object.entries(map).map(([status, count]) => ({ status, count }));
  }, [donations]);

  const timelineData = useMemo(() => {
    return [...impactRecords]
      .sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime())
      .map((r, i) => ({
        label: new Date(r.completedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) || `#${i + 1}`,
        kg: r.quantityKg,
        meals: r.estimatedMeals,
      }));
  }, [impactRecords]);

  const topCategory = useMemo(() => {
    if (categoryData.length === 0) return 'N/A';
    return [...categoryData].sort((a, b) => b.kg - a.kg)[0].category;
  }, [categoryData]);

  const handleGenerateInsights = async () => {
    setLoadingInsight(true);
    try {
      const res = await generateImpactInsights({
        totalCompletedRescues: impactRecords.length,
        liveCompletedCount: liveImpact.length,
        sampleCompletedCount: sampleImpact.length,
        totalKgRedistributed: Number(totalKg.toFixed(1)),
        estimatedMealsServed: totalMeals,
        estimatedCo2eDivertedKg: Number(totalCo2.toFixed(1)),
        topCategory,
        categoryBreakdownKg: categoryData,
        activeListingsCount: donations.filter((d) => ['AVAILABLE', 'REQUESTED'].includes(d.status)).length,
      });
      setInsight(res);
      showToast('AI Impact Insights generated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate AI insights.', 'error');
    } finally {
      setLoadingInsight(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            Impact Analytics & AI Sustainability Insights
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Live completed records ({liveImpact.length}) + clearly labelled sample baseline records ({sampleImpact.length}).
          </p>
        </div>

        <button
          disabled={loadingInsight}
          onClick={handleGenerateInsights}
          className="px-4 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          {loadingInsight ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#FACC15]" />
          ) : (
            <Sparkles className="w-4 h-4 text-[#FACC15]" />
          )}
          <span>{loadingInsight ? 'Analyzing Records...' : 'Generate AI Impact Insights'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Total Food Redistributed</div>
          <div className="font-mono text-2xl font-bold text-[#166534] mt-1 tabular-nums">
            {totalKg.toFixed(1)} kg
          </div>
          <div className="text-xs text-slate-500 mt-1">{impactRecords.length} completed rescues</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Estimated Meals Equivalent</div>
          <div className="font-mono text-2xl font-bold text-[#1F2937] mt-1 tabular-nums">
            {totalMeals}
          </div>
          <div className="text-xs text-slate-500 mt-1">Assumes 0.5 kg / meal</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Estimated CO2e Diverted</div>
          <div className="font-mono text-2xl font-bold text-[#10B981] mt-1 tabular-nums">
            {totalCo2.toFixed(1)} kg
          </div>
          <div className="text-xs text-slate-500 mt-1">Assumes 2.5 kg CO2e / kg food</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Top Food Category</div>
          <div className="font-display text-lg font-bold text-[#1F2937] mt-1 truncate">
            {topCategory}
          </div>
          <div className="text-xs text-slate-500 mt-1">By completed weight</div>
        </div>
      </div>

      {/* Methodology Note */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-3 flex items-start gap-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
        <span>
          <strong>Calculation Assumptions (Estimates):</strong> Meal equivalents are estimated at
          0.5 kg per meal (standard food-bank average). Landfill methane &amp; supply-chain emissions
          diverted are estimated using a 2.5 kg CO2e per kg edible food factor. Live Firestore
          transactions are tracked separately from sample demonstration baselines.
        </span>
      </div>

      {/* AI Impact Insights Panel */}
      {insight && (
        <div className="bg-white rounded-2xl border border-[#10B981]/50 p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#166534]">
            <Sparkles className="w-4 h-4" />
            <span>Gemini AI Impact Analysis</span>
          </div>
          <p className="text-sm text-[#1F2937] leading-relaxed">{insight.executiveSummary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h4 className="text-xs font-bold text-[#1F2937] mb-2">Key Findings</h4>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {insight.keyFindings?.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#1F2937] mb-2">Operational Recommendations</h4>
              <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                {insight.operationalRecommendations?.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            {insight.assumptionsNote}
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-4">
            Redistribution Trend (kg)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4B5563' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4B5563' }} />
                <Tooltip />
                <Area type="monotone" dataKey="kg" name="Kg Rescued" stroke="#166534" fill="#10B981" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-4">
            Volume by Food Category (kg)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#4B5563' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4B5563' }} />
                <Tooltip />
                <Bar dataKey="kg" name="Kg" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-4">
            Current Pipeline Status Distribution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {statusData.map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
