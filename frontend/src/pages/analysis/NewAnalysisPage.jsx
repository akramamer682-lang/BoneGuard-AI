import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBrain,
  faCloudUploadAlt,
  faPlus,
  faCheckCircle,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import { patientService } from '../../services/patient.service';
import { studyService } from '../../services/study.service';
import { analysisService } from '../../services/analysis.service';
import { getImageContentUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { DisclaimerBanner } from '../../components/common/DisclaimerBanner';

const SELECT_CLASS =
  'w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 disabled:opacity-60 transition-all';

export function NewAnalysisPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [patients, setPatients] = useState([]);
  const [studies, setStudies] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(searchParams.get('patientId') || '');
  const [selectedStudyId, setSelectedStudyId] = useState('');
  const [selectedImageId, setSelectedImageId] = useState('');
  const [resultType, setResultType] = useState('full_pipeline');
  const [simulateFailure, setSimulateFailure] = useState(false);

  // Inline new study form
  const [showNewStudy, setShowNewStudy] = useState(false);
  const [newStudy, setNewStudy] = useState({
    modality: 'X-Ray',
    bodyPart: '',
    clinicalIndication: '',
  });
  const [creatingStudy, setCreatingStudy] = useState(false);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Active analysis tracking
  const [submitting, setSubmitting] = useState(false);
  const [activeAnalysis, setActiveAnalysis] = useState(null);

  useEffect(() => {
    patientService
      .list({ limit: 50 })
      .then((res) => setPatients(res.patients || []))
      .catch((err) => showToast(err.message, 'error'));
  }, [showToast]);

  const loadStudiesForPatient = useCallback(
    async (pid) => {
      if (!pid) {
        setStudies([]);
        setSelectedStudyId('');
        setSelectedImageId('');
        return;
      }
      try {
        const res = await studyService.list({ patientId: pid, limit: 50 });
        const list = res.studies || [];
        setStudies(list);
        if (list.length > 0 && !list.some((s) => s._id === selectedStudyId)) {
          setSelectedStudyId(list[0]._id);
          setSelectedImageId(list[0].images?.[0]?._id || '');
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    [selectedStudyId, showToast]
  );

  useEffect(() => {
    loadStudiesForPatient(selectedPatientId);
  }, [selectedPatientId, loadStudiesForPatient]);

  const selectedStudy = studies.find((s) => s._id === selectedStudyId) || null;
  const studyImages = selectedStudy?.images || [];

  useEffect(() => {
    if (selectedStudy && !studyImages.some((i) => i._id === selectedImageId)) {
      setSelectedImageId(studyImages[0]?._id || '');
    }
  }, [selectedStudy, studyImages, selectedImageId]);

  // Poll status while queued/processing
  useEffect(() => {
    if (!activeAnalysis) return undefined;
    if (['Completed', 'Failed'].includes(activeAnalysis.status)) return undefined;

    const timer = setInterval(async () => {
      try {
        const statusData = await analysisService.getStatus(activeAnalysis._id);
        setActiveAnalysis((prev) => (prev ? { ...prev, ...statusData } : prev));
        if (statusData.status === 'Completed' || statusData.status === 'Failed') {
          clearInterval(timer);
        }
      } catch {
        clearInterval(timer);
      }
    }, 900);

    return () => clearInterval(timer);
  }, [activeAnalysis]);

  const handleCreateInlineStudy = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) {
      showToast('Select a patient first.', 'warning');
      return;
    }
    setCreatingStudy(true);
    try {
      const created = await studyService.create({
        patientId: selectedPatientId,
        ...newStudy,
      });
      setStudies((prev) => [created, ...prev]);
      setSelectedStudyId(created._id);
      setShowNewStudy(false);
      setNewStudy({ modality: 'X-Ray', bodyPart: '', clinicalIndication: '' });
      showToast('Study created. Now upload a medical image.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreatingStudy(false);
    }
  };

  const handleUploadImage = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedStudyId) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const data = await studyService.uploadImages(selectedStudyId, files, (evt) => {
        if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
      });
      const updatedStudy = data.study;
      setStudies((prev) => prev.map((s) => (s._id === updatedStudy._id ? updatedStudy : s)));
      const newestImg = updatedStudy.images[updatedStudy.images.length - 1];
      if (newestImg) setSelectedImageId(newestImg._id);
      showToast('Medical image uploaded and verified.', 'success');
      e.target.value = '';
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleStartAnalysis = async () => {
    if (!selectedStudyId || !selectedImageId) {
      showToast('Select a study and uploaded medical image first.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const created = await analysisService.start(selectedStudyId, {
        imageId: selectedImageId,
        resultType,
        simulateFailure,
      });
      setActiveAnalysis(created);
      showToast('AI analysis job submitted.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedImage = studyImages.find((img) => img._id === selectedImageId);

  return (
    <div className="max-w-5xl space-y-5">
      <DisclaimerBanner isMock />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Workflow Steps */}
        <Card
          title="Configure AI Analysis Workflow"
          subtitle="Select patient, study, and radiograph to submit for AI inference"
        >
          <div className="space-y-4">
            {/* Step 1 */}
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                1. Select Patient *
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Choose a patient...</option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fullName} ({p.patientCode})
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-palette-dark">
                  2. Select Imaging Study *
                </label>
                {selectedPatientId && (
                  <button
                    type="button"
                    onClick={() => setShowNewStudy((v) => !v)}
                    className="text-xs text-palette-navy font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <FontAwesomeIcon icon={faPlus} />
                    <span>{showNewStudy ? 'Cancel New Study' : 'Create Study Inline'}</span>
                  </button>
                )}
              </div>
              <select
                value={selectedStudyId}
                onChange={(e) => setSelectedStudyId(e.target.value)}
                disabled={!selectedPatientId}
                className={SELECT_CLASS}
              >
                <option value="">Choose a study...</option>
                {studies.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.studyCode} — {s.modality} ({s.bodyPart}) [{s.images?.length || 0} images]
                  </option>
                ))}
              </select>

              {showNewStudy && (
                <form
                  onSubmit={handleCreateInlineStudy}
                  className="mt-2 p-3 rounded-md bg-palette-ice/35 border border-palette-steel/35 space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newStudy.modality}
                      onChange={(e) => setNewStudy({ ...newStudy, modality: e.target.value })}
                      className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/50 bg-white text-palette-dark"
                    >
                      <option value="X-Ray">X-Ray</option>
                      <option value="CT">CT</option>
                      <option value="MRI">MRI</option>
                      <option value="DXA">DXA</option>
                    </select>
                    <input
                      type="text"
                      value={newStudy.bodyPart}
                      onChange={(e) => setNewStudy({ ...newStudy, bodyPart: e.target.value })}
                      placeholder="Body part (e.g., Tibia)"
                      className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/50 bg-white text-palette-dark"
                      required
                    />
                  </div>
                  <Button type="submit" size="sm" loading={creatingStudy}>
                    Save New Study
                  </Button>
                </form>
              )}
            </div>

            {/* Step 3 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-palette-dark">
                  3. Select or Upload Medical Image *
                </label>
                {selectedStudyId && (
                  <label className="text-xs text-palette-navy font-medium hover:underline cursor-pointer inline-flex items-center gap-1">
                    <FontAwesomeIcon icon={faCloudUploadAlt} />
                    <span>{uploading ? `Uploading ${uploadProgress}%` : 'Upload JPG/PNG'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      onChange={handleUploadImage}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <select
                value={selectedImageId}
                onChange={(e) => setSelectedImageId(e.target.value)}
                disabled={!selectedStudyId || studyImages.length === 0}
                className={SELECT_CLASS}
              >
                {studyImages.length === 0 ? (
                  <option value="">No images uploaded in selected study</option>
                ) : (
                  studyImages.map((img) => (
                    <option key={img._id} value={img._id}>
                      {img.originalName} ({img.width}×{img.height})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Step 4 */}
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                4. Analysis Pipeline
              </label>
              <select
                value={resultType}
                onChange={(e) => setResultType(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="full_pipeline">
                  Full Pipeline (Classification + Detection + Segmentation + Grad-CAM)
                </option>
                <option value="classification_only">Classification Only</option>
                <option value="detection_segmentation">Detection & Segmentation</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-palette-steel">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="accent-palette-navy"
              />
              <span>Simulate AI failure (to test failed state & retry workflow)</span>
            </label>

            <Button
              onClick={handleStartAnalysis}
              loading={submitting}
              disabled={!selectedImageId}
              icon={faBrain}
              className="w-full"
            >
              Start AI Analysis
            </Button>
          </div>
        </Card>

        {/* Right: Image Preview & Live Status Tracker */}
        <div className="space-y-5">
          <Card title="Selected Image Review">
            {!selectedImage ? (
              <div className="h-64 flex items-center justify-center border border-dashed border-palette-steel/45 rounded-md bg-palette-ice/25 text-xs text-palette-steel">
                Select or upload an image to preview it prior to analysis.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="h-64 bg-palette-dark rounded-md flex items-center justify-center overflow-hidden">
                  <img
                    src={getImageContentUrl(selectedImage._id)}
                    alt={selectedImage.originalName}
                    className="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-[1.03]"
                  />
                </div>
                <div className="flex justify-between text-xs text-palette-steel">
                  <span className="font-bold text-palette-dark">{selectedImage.originalName}</span>
                  <span>
                    {selectedImage.width}×{selectedImage.height} px
                  </span>
                </div>
              </div>
            )}
          </Card>

          {activeAnalysis && (
            <Card title="Processing Status">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-palette-steel">
                    ID: {activeAnalysis._id}
                  </span>
                  <Badge label={activeAnalysis.status} />
                </div>

                {['Uploaded', 'Queued', 'Processing'].includes(activeAnalysis.status) && (
                  <div className="flex items-center gap-2.5 text-xs text-palette-navy p-3 rounded bg-palette-ice/50 border border-palette-sky">
                    <FontAwesomeIcon icon={faSpinner} spin />
                    <span>
                      Running asynchronous AI inference pipeline ({activeAnalysis.status})...
                    </span>
                  </div>
                )}

                {activeAnalysis.status === 'Completed' && (
                  <div className="p-3 rounded bg-emerald-50 border border-emerald-300 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-emerald-800 font-bold">
                      <FontAwesomeIcon icon={faCheckCircle} />
                      <span>Analysis completed in {activeAnalysis.processingDuration}s</span>
                    </div>
                    <Button
                      onClick={() => navigate(`/analysis/${activeAnalysis._id}`)}
                      className="w-full"
                    >
                      Open Analysis Results & Viewer
                    </Button>
                  </div>
                )}

                {activeAnalysis.status === 'Failed' && (
                  <div className="p-3 rounded bg-red-50 border border-red-300 space-y-2">
                    <div className="text-xs text-red-800 font-bold">
                      {activeAnalysis.errorMessage}
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/analysis/${activeAnalysis._id}`)}
                      className="w-full"
                    >
                      Inspect & Retry Analysis
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
