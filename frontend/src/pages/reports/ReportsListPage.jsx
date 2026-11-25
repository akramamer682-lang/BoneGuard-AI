import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileMedical, faEye, faDownload } from '@fortawesome/free-solid-svg-icons';
import { reportService } from '../../services/report.service';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

export function ReportsListPage() {
  const { showToast } = useToast();

  const [reports, setReports] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [reviewStatus, setReviewStatus] = useState('');
  const [page, setPage] = useState(1);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.list({
        page,
        limit: 12,
        reviewStatus: reviewStatus || undefined,
      });
      setReports(res.reports || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, reviewStatus, showToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleDownloadPdf = async (report) => {
    try {
      await reportService.downloadPdf(report._id, `${report.reportNumber}.pdf`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <Card
        title="Medical Reports"
        subtitle="Structured decision-support reports requiring clinician review"
        actions={
          <select
            value={reviewStatus}
            onChange={(e) => {
              setReviewStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
          >
            <option value="">All Review Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="reviewed">Reviewed</option>
            <option value="approved">Approved</option>
            <option value="requires_revision">Requires Revision</option>
          </select>
        }
      >
        {loading ? (
          <LoadingSpinner label="Loading medical reports..." />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={faFileMedical}
            title="No medical reports generated yet"
            description="Open any completed AI analysis and click Generate Medical Report."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2.5 pr-3 font-bold">Report No.</th>
                    <th className="py-2.5 pr-3 font-bold">Patient</th>
                    <th className="py-2.5 pr-3 font-bold">Study</th>
                    <th className="py-2.5 pr-3 font-bold">AI Source</th>
                    <th className="py-2.5 pr-3 font-bold">Review Status</th>
                    <th className="py-2.5 pr-3 font-bold">Generated</th>
                    <th className="py-2.5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {reports.map((r) => (
                    <tr key={r._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-3 pr-3 font-mono text-xs text-palette-navy font-semibold">
                        <Link to={`/reports/${r._id}`} className="hover:underline">
                          {r.reportNumber}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 text-xs font-medium text-palette-dark">
                        {r.patientId?.fullName} ({r.patientId?.patientCode})
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {r.studyId?.studyCode} • {r.studyId?.bodyPart}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge label={r.analysisId?.source || 'mock'} />
                      </td>
                      <td className="py-3 pr-3">
                        <Badge label={r.reviewStatus} />
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/reports/${r._id}`}
                            className="p-1.5 rounded border border-palette-steel/40 hover:bg-palette-ice text-xs text-palette-dark transition-all hover:scale-105"
                            title="View Report"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(r)}
                            className="p-1.5 rounded border border-palette-steel/40 hover:bg-palette-ice text-xs text-palette-navy transition-all hover:scale-105"
                            title="Download PDF"
                          >
                            <FontAwesomeIcon icon={faDownload} />
                          </button>
                        </div>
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
