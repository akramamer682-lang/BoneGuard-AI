import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faDownload,
  faPrint,
  faSave,
} from '@fortawesome/free-solid-svg-icons';
import { reportService } from '../../services/report.service';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { DisclaimerBanner } from '../../components/common/DisclaimerBanner';
import { LoadingSpinner, EmptyState } from '../../components/common/EmptyState';

export function ReportDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clinicianNotes, setClinicianNotes] = useState('');
  const [reviewStatus, setReviewStatus] = useState('pending_review');
  const [saving, setSaving] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reportService.getById(id);
      setReport(data);
      setClinicianNotes(data.reportContent?.clinicianNotes || '');
      setReviewStatus(data.reviewStatus || 'pending_review');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleSaveReview = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await reportService.updateReview(id, {
        clinicianNotes,
        reviewStatus,
      });
      setReport((prev) => ({ ...prev, ...updated }));
      showToast('Clinician review and notes saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading medical report..." />;
  if (!report) {
    return <EmptyState title="Report not found" description="Unable to load medical report." />;
  }

  const c = report.reportContent || {};
  const isMock = c.modelInformation?.source === 'mock';

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to="/reports"
          className="inline-flex items-center gap-2 text-xs font-bold text-palette-navy hover:underline"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span>Back to Reports</span>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            icon={faPrint}
            onClick={() => window.print()}
          >
            Print Report
          </Button>
          <Button
            size="sm"
            icon={faDownload}
            onClick={() => reportService.downloadPdf(report._id, `${report.reportNumber}.pdf`)}
          >
            Download PDF
          </Button>
        </div>
      </div>

      <DisclaimerBanner isMock={isMock} />

      <Card
        title={`BoneGuard AI Report — ${report.reportNumber}`}
        subtitle={`Generated: ${new Date(report.createdAt).toLocaleString()}`}
        actions={<Badge label={report.reviewStatus} />}
      >
        <div className="space-y-5 text-xs">
          {/* 1. Patient Info & 2. Study Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-md bg-palette-ice/35 border border-palette-steel/35 space-y-1">
              <h3 className="font-bold text-palette-dark mb-1.5">1. Patient Information</h3>
              <div>Code: {c.patientInformation?.patientCode}</div>
              <div>Name: {c.patientInformation?.fullName}</div>
              <div>DOB: {c.patientInformation?.dateOfBirth}</div>
              <div className="capitalize">Gender: {c.patientInformation?.gender}</div>
            </div>
            <div className="p-3.5 rounded-md bg-palette-ice/35 border border-palette-steel/35 space-y-1">
              <h3 className="font-bold text-palette-dark mb-1.5">2. Imaging Study Information</h3>
              <div>Study Code: {c.studyInformation?.studyCode}</div>
              <div>Modality: {c.studyInformation?.modality}</div>
              <div>Body Part: {c.studyInformation?.bodyPart}</div>
              <div>Study Date: {c.studyInformation?.studyDate}</div>
            </div>
          </div>

          {/* 3. Image Reference */}
          <div className="p-3.5 rounded-md bg-palette-ice/25 border border-palette-steel/30">
            <h3 className="font-bold text-palette-dark mb-1">3. Image Reference</h3>
            <div>
              File: {c.imageReference?.originalName} | Dimensions: {c.imageReference?.dimensions}
            </div>
          </div>

          {/* 4. AI Analysis Summary */}
          <div>
            <h3 className="font-bold text-palette-dark mb-1">4. AI Analysis Summary</h3>
            <p className="text-palette-dark leading-relaxed">{c.aiAnalysisSummary}</p>
          </div>

          {/* 5. Classification Results */}
          <div>
            <h3 className="font-bold text-palette-dark mb-1.5">5. Classification Results</h3>
            <div className="p-3 rounded border border-palette-steel/35 bg-white">
              <div className="font-bold text-palette-dark">
                {c.classificationResults?.predictedClass} (
                {(Number(c.classificationResults?.confidence || 0) * 100).toFixed(1)}%)
              </div>
              <ul className="mt-2 space-y-1 text-palette-steel">
                {(c.classificationResults?.probabilities || []).map((p) => (
                  <li key={p.label}>
                    • {p.label}: {(Number(p.probability) * 100).toFixed(1)}%
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 6. Detection Findings & 7. Segmentation Findings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-bold text-palette-dark mb-1.5">6. Detection Findings</h3>
              {(c.detectionFindings || []).length === 0 ? (
                <p className="text-palette-steel">No detections recorded.</p>
              ) : (
                <ul className="space-y-1.5">
                  {c.detectionFindings.map((d, i) => (
                    <li key={i} className="p-2 rounded border border-palette-steel/35">
                      <div className="font-bold text-palette-dark">{d.label}</div>
                      <div className="text-palette-steel">
                        Confidence: {(d.confidence * 100).toFixed(1)}% • Severity: {d.severity}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="font-bold text-palette-dark mb-1.5">7. Segmentation Findings</h3>
              {(c.segmentationFindings?.regions || []).length === 0 ? (
                <p className="text-palette-steel">No segmentation regions recorded.</p>
              ) : (
                <ul className="space-y-1.5">
                  {c.segmentationFindings.regions.map((r, i) => (
                    <li key={i} className="p-2 rounded border border-palette-steel/35">
                      <div className="font-bold text-palette-dark">{r.label}</div>
                      <div className="text-palette-steel">
                        Area: {r.areaPx} px ({r.percentage}%)
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* 8. Explainability & 9. Model Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-md bg-palette-ice/25 border border-palette-steel/30">
              <h3 className="font-bold text-palette-dark mb-1">8. Explainability Summary</h3>
              <div>Method: {c.explainabilitySummary?.method}</div>
              <div>Peak Region: {c.explainabilitySummary?.peakActivationRegion}</div>
              <p className="mt-1 text-palette-steel">{c.explainabilitySummary?.summary}</p>
            </div>
            <div className="p-3.5 rounded-md bg-palette-ice/25 border border-palette-steel/30">
              <h3 className="font-bold text-palette-dark mb-1">9. Model Information</h3>
              <div>Source: {String(c.modelInformation?.source || 'mock').toUpperCase()}</div>
              <div>Model Version: {c.modelInformation?.modelVersion}</div>
              <div>Processing Duration: {c.modelInformation?.processingDurationSec ?? 'N/A'}s</div>
            </div>
          </div>

          {/* 10. Review Status & 11. Clinician Notes */}
          <form onSubmit={handleSaveReview} className="pt-4 border-t border-palette-steel/25 space-y-3">
            <h3 className="font-bold text-palette-dark">
              10. Review Status & 11. Clinician Notes
            </h3>
            <div>
              <label className="block font-bold text-palette-dark mb-1">Review Status</label>
              <select
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value)}
                className="px-3 py-2 text-xs rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
              >
                <option value="pending_review">Pending Review</option>
                <option value="reviewed">Reviewed</option>
                <option value="approved">Approved</option>
                <option value="requires_revision">Requires Revision</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-palette-dark mb-1">Clinician Notes</label>
              <textarea
                rows={4}
                value={clinicianNotes}
                onChange={(e) => setClinicianNotes(e.target.value)}
                placeholder="Enter clinical correlation, final assessment, and follow-up recommendations..."
                className="w-full px-3 py-2 text-xs rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
              />
            </div>
            <div className="flex justify-end no-print">
              <Button type="submit" size="sm" icon={faSave} loading={saving}>
                Save Clinician Review
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
