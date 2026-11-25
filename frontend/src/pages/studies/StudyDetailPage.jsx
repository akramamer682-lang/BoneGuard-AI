import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faCloudUploadAlt,
  faTrash,
  faBrain,
  faImage,
} from '@fortawesome/free-solid-svg-icons';
import { studyService } from '../../services/study.service';
import { analysisService } from '../../services/analysis.service';
import { getImageContentUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const MAX_BYTES = 20 * 1024 * 1024;

export function StudyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleteImageTarget, setDeleteImageTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [startingId, setStartingId] = useState(null);

  const loadStudy = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studyService.getById(id);
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadStudy();
  }, [loadStudy]);

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        showToast(`Unsupported file "${file.name}". Only JPG, JPEG, and PNG are allowed.`, 'error');
        return;
      }
      if (file.size > MAX_BYTES) {
        showToast(`File "${file.name}" exceeds 20 MB maximum size.`, 'error');
        return;
      }
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      await studyService.uploadImages(id, files, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      });
      showToast('Medical image(s) uploaded and verified.', 'success');
      e.target.value = '';
      loadStudy();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteImage = async () => {
    if (!deleteImageTarget) return;
    setDeleting(true);
    try {
      await studyService.deleteImage(deleteImageTarget._id);
      showToast('Image deleted from secure storage.', 'success');
      setDeleteImageTarget(null);
      loadStudy();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleAnalyzeImage = async (imageId) => {
    setStartingId(imageId);
    try {
      const analysis = await analysisService.start(id, { imageId });
      showToast('AI analysis queued.', 'success');
      navigate(`/analysis/${analysis._id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setStartingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading study details..." />;
  if (!data?.study) {
    return <EmptyState title="Study not found" description="Unable to load imaging study." />;
  }

  const { study, analyses = [] } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/studies"
          className="inline-flex items-center gap-2 text-xs font-bold text-palette-navy hover:underline"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span>Back to Studies</span>
        </Link>
        <Badge label={study.status} />
      </div>

      <Card
        title={`${study.studyCode} — ${study.modality} (${study.bodyPart})`}
        subtitle={`Patient: ${study.patientId?.fullName} (${study.patientId?.patientCode}) • Study Date: ${new Date(
          study.studyDate
        ).toLocaleDateString()}`}
      >
        <p className="text-xs text-palette-dark mb-4">
          <strong>Clinical Indication:</strong>{' '}
          {study.clinicalIndication || 'Not specified'}
        </p>

        {/* Secure Upload Box */}
        <div className="p-4 rounded-md border border-dashed border-palette-steel/60 bg-palette-ice/35">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-palette-navy text-palette-ice flex items-center justify-center">
                <FontAwesomeIcon icon={faCloudUploadAlt} className="text-lg" />
              </div>
              <div>
                <div className="text-sm font-bold text-palette-dark">
                  Upload Medical Images
                </div>
                <div className="text-xs text-palette-steel">
                  Validated JPG, JPEG, or PNG up to 20 MB (DICOM pipeline ready)
                </div>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-palette-navy hover:bg-palette-dark text-white text-xs font-medium cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]">
              <FontAwesomeIcon icon={faCloudUploadAlt} />
              <span>{uploading ? `Uploading ${uploadProgress}%` : 'Select Image(s)'}</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                multiple
                disabled={uploading}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
          {uploading && (
            <div className="mt-3 h-2 rounded-full bg-white border border-palette-steel/35 overflow-hidden">
              <div
                className="h-full bg-palette-navy transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      </Card>

      {/* Images Grid */}
      <Card title={`Uploaded Images (${study.images?.length || 0})`}>
        {(study.images || []).length === 0 ? (
          <EmptyState
            icon={faImage}
            title="No images in this study"
            description="Upload one or more radiographs above to begin AI-assisted review."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {study.images.map((img) => (
              <div
                key={img._id}
                className="border border-palette-steel/35 rounded-md overflow-hidden bg-white shadow-subtle flex flex-col transition-all duration-200 hover:shadow-card hover:border-palette-sky"
              >
                <div className="h-52 bg-palette-dark flex items-center justify-center overflow-hidden">
                  <img
                    src={getImageContentUrl(img._id)}
                    alt={img.originalName}
                    className="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-palette-dark truncate">
                      {img.originalName}
                    </div>
                    <div className="text-[11px] text-palette-steel mt-0.5">
                      {img.detectedFormat?.toUpperCase()} • {img.width}×{img.height} px •{' '}
                      {(img.sizeBytes / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-palette-steel/25">
                    <Button
                      size="sm"
                      icon={faBrain}
                      loading={startingId === img._id}
                      onClick={() => handleAnalyzeImage(img._id)}
                    >
                      Run AI Analysis
                    </Button>
                    {user?.role !== 'researcher' && (
                      <button
                        type="button"
                        onClick={() => setDeleteImageTarget(img)}
                        className="p-2 rounded border border-palette-steel/40 hover:bg-red-50 text-red-700 text-xs transition-all hover:scale-105"
                        title="Delete Image"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Linked Analyses */}
      {analyses.length > 0 && (
        <Card title="Study Analyses">
          <div className="space-y-2">
            {analyses.map((a) => (
              <Link
                key={a._id}
                to={`/analysis/${a._id}`}
                className="flex items-center justify-between p-3 rounded border border-palette-steel/35 hover:bg-palette-ice/35 hover:border-palette-sky text-xs transition-all"
              >
                <div>
                  <div className="font-bold text-palette-dark">
                    {a.classification?.label || a.imageReference?.originalName}
                  </div>
                  <div className="text-palette-steel mt-0.5">
                    {new Date(a.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge label={a.source} />
                  <Badge label={a.status} />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteImageTarget)}
        title="Delete Medical Image"
        message={`Permanently delete "${deleteImageTarget?.originalName}" from secure storage?`}
        confirmLabel="Delete Image"
        loading={deleting}
        onConfirm={handleDeleteImage}
        onCancel={() => setDeleteImageTarget(null)}
      />
    </div>
  );
}
