import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faFileMedical,
  faRedo,
  faSpinner,
  faExclamationCircle,
} from '@fortawesome/free-solid-svg-icons';
import { analysisService } from '../../services/analysis.service';
import { reportService } from '../../services/report.service';
import { getImageContentUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { DisclaimerBanner } from '../../components/common/DisclaimerBanner';
import { LoadingSpinner, EmptyState } from '../../components/common/EmptyState';
import { MedicalImageViewer } from '../../components/viewer/MedicalImageViewer';

export function AnalysisResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  const loadAnalysis = useCallback(async () => {
    try {
      const data = await analysisService.getById(id);
      setAnalysis(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  // Poll while non-terminal status
  useEffect(() => {
    if (!analysis || ['Completed', 'Failed', 'Draft'].includes(analysis.status)) {
      return undefined;
    }
    const timer = setInterval(async () => {
      try {
        const statusRes = await analysisService.getStatus(id);
        if (statusRes.status !== analysis.status) {
          loadAnalysis();
        }
      } catch {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [analysis, id, loadAnalysis]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const updated = await analysisService.retry(id, { simulateFailure: false });
      setAnalysis(updated);
      showToast('Analysis requeued for processing.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRetrying(false);
    }
  };

  const handleGenerateReport = async () => {
    setGeneratingReport(true);
    try {
      const report = await reportService.create(id);
      showToast(`Report ${report.reportNumber} generated.`, 'success');
      navigate(`/reports/${report._id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setGeneratingReport(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading AI analysis results..." />;
  if (!analysis) {
    return <EmptyState title="Analysis not found" description="Unable to load analysis record." />;
  }

  const isMock = analysis.source === 'mock';
  const segRegions = analysis.segmentation?.maskData?.regions || [];
  const defaultOpacity = user?.preferences?.application?.defaultViewerOpacity ?? 0.6;

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/analysis/history"
          className="inline-flex items-center gap-2 text-xs font-bold text-palette-navy hover:underline"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span>Back to Analysis History</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge label={isMock ? 'MOCK AI RESULT' : 'REAL AI RESULT'} variant={analysis.source} />
          <Badge label={analysis.status} />
          {analysis.status === 'Completed' && (
            <Button
              size="sm"
              icon={faFileMedical}
              loading={generatingReport}
              onClick={handleGenerateReport}
            >
              Generate Medical Report
            </Button>
          )}
          {analysis.status === 'Failed' && (
            <Button
              size="sm"
              variant="outline"
              icon={faRedo}
              loading={retrying}
              onClick={handleRetry}
            >
              Retry Analysis
            </Button>
          )}
        </div>
      </div>

      <DisclaimerBanner isMock={isMock} />

      {/* Processing / Failed State Banners */}
      {['Uploaded', 'Queued', 'Processing'].includes(analysis.status) && (
        <Card>
          <div className="flex items-center gap-3 text-sm text-palette-navy py-4">
            <FontAwesomeIcon icon={faSpinner} spin className="text-lg" />
            <div>
              <div className="font-bold">
                Analysis Status: {analysis.status}
              </div>
              <div className="text-xs text-palette-steel">
                This page updates automatically as soon as inference completes.
              </div>
            </div>
          </div>
        </Card>
      )}

      {analysis.status === 'Failed' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4 py-2 text-red-700">
            <div className="flex items-center gap-3">
              <FontAwesomeIcon icon={faExclamationCircle} className="text-xl" />
              <div>
                <div className="text-sm font-bold">Analysis Processing Failed</div>
                <div className="text-xs">{analysis.errorMessage || 'Unknown processing failure.'}</div>
              </div>
            </div>
            <Button variant="primary" icon={faRedo} loading={retrying} onClick={handleRetry}>
              Retry Safely
            </Button>
          </div>
        </Card>
      )}

      {/* Interactive Medical Image Viewer */}
      {analysis.imageReference?.imageId && (
        <MedicalImageViewer
          imageUrl={getImageContentUrl(analysis.imageReference.imageId)}
          imageAlt={analysis.imageReference.originalName}
          naturalWidth={analysis.imageReference.width || 1024}
          naturalHeight={analysis.imageReference.height || 1024}
          detections={analysis.detections || []}
          segmentation={analysis.segmentation}
          explainability={analysis.explainability}
          initialOpacity={defaultOpacity}
        />
      )}

      {/* Analysis Information & Results Grid */}
      {analysis.status === 'Completed' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 1. Classification */}
          <Card
            title="Classification"
            subtitle={`Model Version: ${analysis.modelVersion || 'N/A'}`}
          >
            <div className="p-3.5 rounded-md bg-palette-ice/40 border border-palette-steel/35 mb-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-palette-steel">Predicted Class</div>
                <div className="text-base font-bold text-palette-dark pr-1">
                  {analysis.classification?.label || 'N/A'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-palette-steel">Confidence</div>
                <div className="text-lg font-bold text-palette-navy pr-1">
                  {(Number(analysis.classification?.confidence || 0) * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold text-palette-dark">Probability Distribution</div>
              {(analysis.classification?.probabilities || []).map((item) => {
                const pct = (Number(item.probability || 0) * 100).toFixed(1);
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-palette-dark">{item.label}</span>
                      <span className="font-bold text-palette-navy">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-palette-ice/50 border border-palette-steel/30 overflow-hidden">
                      <div
                        className="h-full bg-palette-navy"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* 2. Object Detection */}
          <Card
            title="Object Detection"
            subtitle={`${(analysis.detections || []).length} localized region(s) identified`}
          >
            {(analysis.detections || []).length === 0 ? (
              <p className="text-xs text-palette-steel">No bounding-box detections reported.</p>
            ) : (
              <div className="space-y-3">
                {analysis.detections.map((det, idx) => (
                  <div
                    key={det.id || idx}
                    className="p-3 rounded-md bg-palette-ice/35 border border-palette-steel/35 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-palette-dark">
                      <span>{det.label}</span>
                      <span className="text-palette-navy">
                        {(Number(det.confidence || 0) * 100).toFixed(1)}% confidence
                      </span>
                    </div>
                    <div className="text-palette-steel mt-1 flex flex-wrap gap-3">
                      <span>Severity: {det.severity}</span>
                      <span>
                        Coordinates: x={det.bbox?.x}, y={det.bbox?.y}, w={det.bbox?.width}, h=
                        {det.bbox?.height} px
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 3. Segmentation */}
          <Card
            title="Segmentation"
            subtitle="Region-of-interest masks overlaid in the viewer above"
          >
            {segRegions.length === 0 ? (
              <p className="text-xs text-palette-steel">No segmentation masks returned.</p>
            ) : (
              <div className="space-y-2.5">
                {segRegions.map((reg, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-md bg-palette-ice/35 border border-palette-steel/35 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-sm inline-block border border-palette-steel/40"
                        style={{ backgroundColor: reg.color || '#5483B3' }}
                      />
                      <span className="font-bold text-palette-dark">{reg.label}</span>
                    </div>
                    <div className="text-palette-steel">
                      {reg.areaPx} px ({reg.percentage}%)
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 4. Explainability */}
          <Card
            title="Explainability (Grad-CAM)"
            subtitle={analysis.explainability?.method || 'Attribution Map'}
          >
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-md bg-palette-ice/40 border border-palette-steel/35">
                <div className="text-palette-steel">Peak Activation Region</div>
                <div className="font-bold text-palette-dark mt-0.5">
                  {analysis.explainability?.peakActivationRegion || 'N/A'}
                </div>
              </div>
              <p className="text-palette-dark leading-relaxed">
                {analysis.explainability?.summary}
              </p>
              <p className="text-palette-steel">
                Use the <strong>Compare</strong> and <strong>Grad-CAM</strong> controls in the
                medical viewer above to inspect original radiograph vs. heatmap overlay.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* 5. Analysis Information */}
      <Card title="Analysis Metadata & Audit Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-palette-steel block">Analysis ID</span>
            <span className="font-mono text-palette-dark break-all">{analysis._id}</span>
          </div>
          <div>
            <span className="text-palette-steel block">Patient Reference</span>
            <Link
              to={`/patients/${analysis.patientId?._id}`}
              className="font-bold text-palette-navy hover:underline"
            >
              {analysis.patientId?.fullName} ({analysis.patientId?.patientCode})
            </Link>
          </div>
          <div>
            <span className="text-palette-steel block">Imaging Study</span>
            <Link
              to={`/studies/${analysis.studyId?._id}`}
              className="font-bold text-palette-navy hover:underline"
            >
              {analysis.studyId?.studyCode} ({analysis.studyId?.modality} •{' '}
              {analysis.studyId?.bodyPart})
            </Link>
          </div>
          <div>
            <span className="text-palette-steel block">Processing Date</span>
            <span className="font-bold text-palette-dark">
              {new Date(analysis.createdAt).toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-palette-steel block">Processing Duration</span>
            <span className="font-bold text-palette-dark">
              {analysis.processingDuration !== null ? `${analysis.processingDuration} sec` : 'Pending'}
            </span>
          </div>
          <div>
            <span className="text-palette-steel block">Model Version</span>
            <span className="font-bold text-palette-dark">{analysis.modelVersion || 'N/A'}</span>
          </div>
          <div>
            <span className="text-palette-steel block">Result Source</span>
            <Badge label={analysis.source} />
          </div>
          <div>
            <span className="text-palette-steel block">Processing Status</span>
            <Badge label={analysis.status} />
          </div>
        </div>
      </Card>
    </div>
  );
}
