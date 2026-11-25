import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUserInjured,
  faXRay,
  faBrain,
  faCheckCircle,
  faClock,
  faTimesCircle,
  faPlus,
  faFileMedical,
  faFlask,
} from '@fortawesome/free-solid-svg-icons';
import { dashboardService } from '../../services/dashboard.service';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [statsData, analysesData, activityData] = await Promise.all([
          dashboardService.getStats(),
          dashboardService.getRecentAnalyses(),
          dashboardService.getRecentActivity(),
        ]);
        if (!active) return;
        setData(statsData);
        setRecentAnalyses(analysesData || []);
        setRecentActivity(activityData || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading clinical dashboard..." />;

  if (error) {
    return (
      <div className="p-4 rounded-md bg-red-50 border border-red-300 text-red-800 text-sm">
        Failed to load dashboard statistics: {error}
      </div>
    );
  }

  const stats = data?.stats || {};
  const statCards = [
    {
      label: 'Total Patients',
      value: stats.totalPatients ?? 0,
      icon: faUserInjured,
      color: 'text-palette-navy bg-palette-ice',
      stagger: 'stagger-1',
    },
    {
      label: 'Imaging Studies',
      value: stats.totalStudies ?? 0,
      icon: faXRay,
      color: 'text-palette-dark bg-palette-sky/35',
      stagger: 'stagger-2',
    },
    {
      label: 'Total AI Analyses',
      value: stats.totalAnalyses ?? 0,
      icon: faBrain,
      color: 'text-palette-navy bg-palette-ice',
      stagger: 'stagger-3',
    },
    {
      label: 'Completed Analyses',
      value: stats.completedAnalyses ?? 0,
      icon: faCheckCircle,
      color: 'text-emerald-800 bg-emerald-100',
      stagger: 'stagger-4',
    },
    {
      label: 'Pending Analyses',
      value: stats.pendingAnalyses ?? 0,
      icon: faClock,
      color: 'text-amber-800 bg-amber-100',
      stagger: 'stagger-5',
    },
    {
      label: 'Failed Analyses',
      value: stats.failedAnalyses ?? 0,
      icon: faTimesCircle,
      color: 'text-red-800 bg-red-100',
      stagger: 'stagger-6',
    },
  ];

  const series = data?.activitySeries || [];
  const maxDayCount = Math.max(1, ...series.map((d) => d.total));
  const distribution = data?.statusDistribution || [];
  const totalDist = Math.max(1, distribution.reduce((acc, item) => acc + item.value, 0));

  return (
    <div className="space-y-6">
      {/* AI Provider Status Banner + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-palette-steel/35 rounded-md p-4 shadow-subtle card-enter">
        <div className="flex items-center gap-3 text-xs">
          <span className="w-8 h-8 rounded-md bg-palette-ice text-palette-navy flex items-center justify-center">
            <FontAwesomeIcon icon={faFlask} />
          </span>
          <div>
            <div className="font-bold text-palette-dark">
              AI Integration Mode: {String(data?.aiProvider?.provider || 'mock').toUpperCase()}
            </div>
            <div className="text-palette-steel">{data?.aiProvider?.modeDescription}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/patients?action=new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-palette-steel/45 bg-palette-ice/40 hover:bg-palette-ice text-xs font-medium text-palette-dark transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faPlus} />
            <span>Add Patient</span>
          </Link>
          <Link
            to="/studies?action=new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-palette-steel/45 bg-palette-ice/40 hover:bg-palette-ice text-xs font-medium text-palette-dark transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faXRay} />
            <span>New Study</span>
          </Link>
          <Link
            to="/analysis/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-palette-navy hover:bg-palette-dark text-xs font-medium text-white shadow-subtle transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faBrain} />
            <span>Start AI Analysis</span>
          </Link>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-palette-steel/45 bg-white hover:bg-palette-ice/35 text-xs font-medium text-palette-dark transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faFileMedical} />
            <span>Reports ({stats.totalReports ?? 0})</span>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((item) => (
          <div
            key={item.label}
            className={`bg-white border border-palette-steel/35 rounded-md p-4 shadow-subtle card-enter ${item.stagger} transition-all duration-200 hover:scale-[1.02] hover:shadow-card hover:border-palette-sky`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`w-8 h-8 rounded-md flex items-center justify-center ${item.color}`}>
                <FontAwesomeIcon icon={item.icon} className="text-sm" />
              </span>
            </div>
            <div className="text-2xl font-bold text-palette-dark pr-1">{item.value}</div>
            <div className="text-xs text-palette-steel mt-0.5">{item.label}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card
          title="7-Day Analysis Activity"
          subtitle="Daily AI analysis volume recorded in MongoDB"
          className="lg:col-span-2"
        >
          {stats.totalAnalyses === 0 ? (
            <EmptyState
              title="No analysis activity yet"
              description="Submit an imaging study for AI analysis to visualize daily processing trends."
            />
          ) : (
            <div className="h-48 flex items-end justify-between gap-2 pt-4">
              {series.map((day) => {
                const heightPct = Math.round((day.total / maxDayCount) * 100);
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-bold text-palette-dark">{day.total}</span>
                    <div className="w-full max-w-[42px] bg-palette-ice/50 rounded-t border border-palette-steel/35 h-32 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-palette-navy transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                        title={`${day.date}: ${day.total} total (${day.completed} completed)`}
                      />
                    </div>
                    <span className="text-[10px] text-palette-steel">{day.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title="Analysis Status Overview" subtitle="Distribution across processing states">
          <div className="space-y-4">
            {distribution.map((item) => {
              const pct = stats.totalAnalyses > 0 ? Math.round((item.value / totalDist) * 100) : 0;
              const barColor =
                item.label === 'Completed'
                  ? 'bg-emerald-600'
                  : item.label === 'Failed'
                  ? 'bg-red-600'
                  : 'bg-amber-500';
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-palette-dark">{item.label}</span>
                    <span className="text-palette-steel">
                      {item.value} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-palette-ice/50 border border-palette-steel/30 overflow-hidden">
                    <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Recent Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card
          title="Recent Patients"
          actions={
            <Link to="/patients" className="text-xs text-palette-navy font-medium hover:underline">
              View All
            </Link>
          }
        >
          {(data?.recentPatients || []).length === 0 ? (
            <EmptyState
              title="No patients registered"
              description="Add a patient record to begin managing imaging studies."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2 pr-3 font-bold">Code</th>
                    <th className="py-2 pr-3 font-bold">Full Name</th>
                    <th className="py-2 pr-3 font-bold">Gender</th>
                    <th className="py-2 font-bold">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {data.recentPatients.map((p) => (
                    <tr key={p._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-2.5 pr-3 font-mono text-xs text-palette-navy font-semibold">
                        <Link to={`/patients/${p._id}`} className="hover:underline">
                          {p.patientCode}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-palette-dark">{p.fullName}</td>
                      <td className="py-2.5 pr-3 capitalize text-xs text-palette-steel">{p.gender}</td>
                      <td className="py-2.5 text-xs text-palette-steel">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Recent Imaging Studies"
          actions={
            <Link to="/studies" className="text-xs text-palette-navy font-medium hover:underline">
              View All
            </Link>
          }
        >
          {(data?.recentStudies || []).length === 0 ? (
            <EmptyState
              title="No imaging studies uploaded"
              description="Create an imaging study and upload radiographic images."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2 pr-3 font-bold">Study</th>
                    <th className="py-2 pr-3 font-bold">Patient</th>
                    <th className="py-2 pr-3 font-bold">Modality / Part</th>
                    <th className="py-2 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {data.recentStudies.map((s) => (
                    <tr key={s._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-2.5 pr-3 font-mono text-xs text-palette-navy font-semibold">
                        <Link to={`/studies/${s._id}`} className="hover:underline">
                          {s.studyCode}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-palette-dark">
                        {s.patientId?.fullName || 'N/A'}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-palette-steel">
                        {s.modality} • {s.bodyPart} ({s.imageCount} img)
                      </td>
                      <td className="py-2.5">
                        <Badge label={s.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Analyses & Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card
          title="Recent Analysis Results"
          className="xl:col-span-2"
          actions={
            <Link to="/analysis/history" className="text-xs text-palette-navy font-medium hover:underline">
              Full History
            </Link>
          }
        >
          {recentAnalyses.length === 0 ? (
            <EmptyState
              title="No analyses executed yet"
              description="Run an AI analysis from the New Analysis workflow."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2 pr-3 font-bold">Patient</th>
                    <th className="py-2 pr-3 font-bold">Study</th>
                    <th className="py-2 pr-3 font-bold">Classification</th>
                    <th className="py-2 pr-3 font-bold">Source</th>
                    <th className="py-2 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {recentAnalyses.map((a) => (
                    <tr key={a._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-2.5 pr-3 text-xs font-medium text-palette-dark">
                        {a.patientId?.fullName || 'N/A'}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-palette-steel">
                        {a.studyId?.studyCode} ({a.studyId?.bodyPart})
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-palette-navy font-semibold">
                        <Link to={`/analysis/${a._id}`} className="hover:underline">
                          {a.classification?.label || 'Pending result'}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge label={a.source} />
                      </td>
                      <td className="py-2.5">
                        <Badge label={a.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Recent Activity">
          {recentActivity.length === 0 ? (
            <EmptyState
              title="No activity logged"
              description="Clinical and security actions will appear here."
            />
          ) : (
            <ul className="space-y-2.5">
              {recentActivity.slice(0, 6).map((act) => (
                <li
                  key={act._id}
                  className="p-2.5 rounded bg-palette-ice/35 border border-palette-steel/30 text-xs transition-colors hover:bg-palette-ice/55"
                >
                  <div className="font-bold text-palette-dark">
                    {String(act.action).replace(/_/g, ' ')}
                  </div>
                  <div className="text-[11px] text-palette-steel mt-0.5">
                    {act.resourceType} • {new Date(act.timestamp).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
