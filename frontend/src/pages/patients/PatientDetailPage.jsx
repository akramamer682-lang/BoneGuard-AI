import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faPlus, faXRay, faBrain } from '@fortawesome/free-solid-svg-icons';
import { patientService } from '../../services/patient.service';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';

export function PatientDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [condition, setCondition] = useState('');
  const [year, setYear] = useState('');
  const [notes, setNotes] = useState('');
  const [addingHistory, setAddingHistory] = useState(false);

  const loadPatient = useCallback(async () => {
    setLoading(true);
    try {
      const res = await patientService.getById(id);
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadPatient();
  }, [loadPatient]);

  const handleAddHistory = async (e) => {
    e.preventDefault();
    if (!condition.trim() || !data?.patient) return;
    setAddingHistory(true);
    try {
      const updatedHistory = [
        ...(data.patient.medicalHistory || []),
        {
          condition: condition.trim(),
          diagnosedYear: year ? Number(year) : undefined,
          notes: notes.trim(),
        },
      ];
      await patientService.update(id, { medicalHistory: updatedHistory });
      setCondition('');
      setYear('');
      setNotes('');
      showToast('Medical history entry added.', 'success');
      loadPatient();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAddingHistory(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading patient record..." />;
  if (!data?.patient) {
    return (
      <EmptyState
        title="Patient not found"
        description="The requested patient record could not be loaded."
      />
    );
  }

  const { patient, studies = [], analyses = [] } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/patients"
          className="inline-flex items-center gap-2 text-xs font-bold text-palette-navy hover:underline"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span>Back to Patients</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/studies?patientId=${patient._id}&action=new`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-palette-steel/45 bg-white hover:bg-palette-ice/40 text-xs font-medium text-palette-dark transition-all hover:scale-[1.02]"
          >
            <FontAwesomeIcon icon={faXRay} />
            <span>New Imaging Study</span>
          </Link>
          <Link
            to={`/analysis/new?patientId=${patient._id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-palette-navy hover:bg-palette-dark text-xs font-medium text-white transition-all hover:scale-[1.02]"
          >
            <FontAwesomeIcon icon={faBrain} />
            <span>Start AI Analysis</span>
          </Link>
        </div>
      </div>

      {/* Patient Overview */}
      <Card title={`${patient.fullName} (${patient.patientCode})`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-palette-steel block">Date of Birth</span>
            <span className="font-bold text-palette-dark">
              {patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-palette-steel block">Gender</span>
            <span className="font-bold text-palette-dark capitalize">{patient.gender}</span>
          </div>
          <div>
            <span className="text-palette-steel block">Phone / Email</span>
            <span className="font-bold text-palette-dark">
              {patient.contactInformation?.phone || 'N/A'} /{' '}
              {patient.contactInformation?.email || 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-palette-steel block">Emergency Contact</span>
            <span className="font-bold text-palette-dark">
              {patient.contactInformation?.emergencyContact || 'Not specified'}
            </span>
          </div>
        </div>
        {patient.medicalNotes && (
          <div className="mt-4 p-3 rounded bg-palette-ice/35 border border-palette-steel/30 text-xs text-palette-dark">
            <strong className="block mb-1">Clinical Notes:</strong>
            {patient.medicalNotes}
          </div>
        )}
      </Card>

      {/* Medical History */}
      <Card title="Orthopedic & Medical History">
        <div className="space-y-3 mb-4">
          {(patient.medicalHistory || []).length === 0 ? (
            <p className="text-xs text-palette-steel">No medical history entries recorded yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {patient.medicalHistory.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="p-3 rounded-md bg-palette-ice/35 border border-palette-steel/30 text-xs transition-all hover:border-palette-sky"
                >
                  <div className="flex justify-between font-bold text-palette-dark">
                    <span>{item.condition}</span>
                    {item.diagnosedYear && (
                      <span className="text-palette-navy">{item.diagnosedYear}</span>
                    )}
                  </div>
                  {item.notes && <p className="text-palette-steel mt-1">{item.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleAddHistory}
          className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 border-t border-palette-steel/25"
        >
          <input
            type="text"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            placeholder="Condition (e.g., Osteopenia)"
            className="px-3 py-1.5 text-xs rounded border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
            required
          />
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Year (e.g., 2022)"
            className="px-3 py-1.5 text-xs rounded border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Clinical notes..."
            className="px-3 py-1.5 text-xs rounded border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy"
          />
          <Button type="submit" size="sm" icon={faPlus} loading={addingHistory}>
            Add Entry
          </Button>
        </form>
      </Card>

      {/* Associated Studies & Analyses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title={`Imaging Studies (${studies.length})`}>
          {studies.length === 0 ? (
            <EmptyState title="No studies yet" description="Create an imaging study for this patient." />
          ) : (
            <div className="space-y-2">
              {studies.map((s) => (
                <Link
                  key={s._id}
                  to={`/studies/${s._id}`}
                  className="flex items-center justify-between p-3 rounded border border-palette-steel/35 hover:bg-palette-ice/35 hover:border-palette-sky transition-all"
                >
                  <div>
                    <div className="text-xs font-mono font-bold text-palette-navy">
                      {s.studyCode}
                    </div>
                    <div className="text-xs text-palette-dark mt-0.5">
                      {s.modality} • {s.bodyPart} ({s.images?.length || 0} images)
                    </div>
                  </div>
                  <Badge label={s.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title={`AI Analyses (${analyses.length})`}>
          {analyses.length === 0 ? (
            <EmptyState title="No analyses yet" description="Start an AI analysis from an uploaded study." />
          ) : (
            <div className="space-y-2">
              {analyses.map((a) => (
                <Link
                  key={a._id}
                  to={`/analysis/${a._id}`}
                  className="flex items-center justify-between p-3 rounded border border-palette-steel/35 hover:bg-palette-ice/35 hover:border-palette-sky transition-all"
                >
                  <div>
                    <div className="text-xs font-bold text-palette-dark">
                      {a.classification?.label || a.imageReference?.originalName}
                    </div>
                    <div className="text-[11px] text-palette-steel mt-0.5">
                      {new Date(a.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge label={a.source} />
                    <Badge label={a.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
