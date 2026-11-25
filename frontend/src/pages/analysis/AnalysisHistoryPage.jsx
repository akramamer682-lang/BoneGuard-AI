import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch, faEye, faHistory, faPlus } from '@fortawesome/free-solid-svg-icons';
import { analysisService } from '../../services/analysis.service';
import { patientService } from '../../services/patient.service';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export function AnalysisHistoryPage() {
  const { showToast } = useToast();

  const [analyses, setAnalyses] = useState([]);
  const [patients, setPatients] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [patientId, setPatientId] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    patientService
      .list({ limit: 50 })
      .then((res) => setPatients(res.patients || []))
      .catch(() => {});
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analysisService.list({
        page,
        limit: 12,
        search: debouncedSearch || undefined,
        patientId: patientId || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setAnalyses(res.analyses || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, patientId, status, dateFrom, dateTo, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-5">
      <Card
        title="Analysis History"
        subtitle="Audit all past and active AI imaging analyses"
        actions={
          <Link
            to="/analysis/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-palette-navy hover:bg-palette-dark text-white text-xs font-medium transition-all hover:scale-[1.02]"
          >
            <FontAwesomeIcon icon={faPlus} />
            <span>New Analysis</span>
          </Link>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          <div className="relative lg:col-span-2">
            <FontAwesomeIcon
              icon={faSearch}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-palette-steel text-xs"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search classification, image, model..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
            />
          </div>
          <select
            value={patientId}
            onChange={(e) => {
              setPatientId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
          >
            <option value="">All Patients</option>
            {patients.map((p) => (
              <option key={p._id} value={p._id}>
                {p.fullName}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
          >
            <option value="">All Statuses</option>
            <option value="Queued">Queued</option>
            <option value="Processing">Processing</option>
            <option value="Completed">Completed</option>
            <option value="Failed">Failed</option>
          </select>
          <div className="flex gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-1/2 px-2 py-2 text-xs rounded-md border border-palette-steel/50 bg-white text-palette-dark"
              title="From date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-1/2 px-2 py-2 text-xs rounded-md border border-palette-steel/50 bg-white text-palette-dark"
              title="To date"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading analysis history..." />
        ) : analyses.length === 0 ? (
          <EmptyState
            icon={faHistory}
            title="No analyses match your filters"
            description="Run a new AI analysis or clear search filters."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2.5 pr-3 font-bold">Date</th>
                    <th className="py-2.5 pr-3 font-bold">Patient</th>
                    <th className="py-2.5 pr-3 font-bold">Study</th>
                    <th className="py-2.5 pr-3 font-bold">Prediction</th>
                    <th className="py-2.5 pr-3 font-bold">Source</th>
                    <th className="py-2.5 pr-3 font-bold">Status</th>
                    <th className="py-2.5 text-right font-bold">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {analyses.map((a) => (
                    <tr key={a._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {new Date(a.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 pr-3 text-xs font-medium text-palette-dark">
                        {a.patientId?.fullName} ({a.patientId?.patientCode})
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {a.studyId?.studyCode} • {a.studyId?.bodyPart}
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-dark">
                        {a.classification?.label || '—'}
                        {a.classification?.confidence !== null &&
                          a.classification?.confidence !== undefined && (
                            <span className="text-palette-navy font-bold ml-1">
                              ({(a.classification.confidence * 100).toFixed(0)}%)
                            </span>
                          )}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge label={a.source} />
                      </td>
                      <td className="py-3 pr-3">
                        <Badge label={a.status} />
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/analysis/${a._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-palette-steel/40 hover:bg-palette-ice text-xs text-palette-navy font-medium transition-all hover:scale-105"
                        >
                          <FontAwesomeIcon icon={faEye} />
                          <span>Inspect</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
