import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faSearch, faXRay, faEye, faTrash } from '@fortawesome/free-solid-svg-icons';
import { studyService } from '../../services/study.service';
import { patientService } from '../../services/patient.service';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all';

export function StudiesListPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [studies, setStudies] = useState([]);
  const [patients, setPatients] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [modalityFilter, setModalityFilter] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'new');
  const [form, setForm] = useState({
    patientId: searchParams.get('patientId') || '',
    modality: user?.preferences?.application?.defaultModality || 'X-Ray',
    bodyPart: '',
    studyDate: new Date().toISOString().slice(0, 10),
    clinicalIndication: '',
  });
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadStudies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studyService.list({
        page,
        limit: 12,
        search: debouncedSearch || undefined,
        modality: modalityFilter || undefined,
      });
      setStudies(res.studies || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, modalityFilter, showToast]);

  useEffect(() => {
    loadStudies();
  }, [loadStudies]);

  useEffect(() => {
    patientService
      .list({ limit: 50 })
      .then((res) => setPatients(res.patients || []))
      .catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await studyService.create(form);
      showToast('Imaging study created.', 'success');
      setModalOpen(false);
      loadStudies();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await studyService.remove(deleteTarget._id);
      showToast('Imaging study deleted.', 'success');
      setDeleteTarget(null);
      loadStudies();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card
        title="Imaging Studies"
        subtitle="Organize radiographic and skeletal imaging studies by patient and date"
        actions={
          <Button icon={faPlus} onClick={() => setModalOpen(true)}>
            Create Study
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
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
              placeholder="Search by study code or body part..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
            />
          </div>
          <select
            value={modalityFilter}
            onChange={(e) => {
              setModalityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
          >
            <option value="">All Modalities</option>
            <option value="X-Ray">X-Ray</option>
            <option value="CT">CT</option>
            <option value="MRI">MRI</option>
            <option value="DXA">DXA</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading imaging studies..." />
        ) : studies.length === 0 ? (
          <EmptyState
            icon={faXRay}
            title="No imaging studies found"
            description="Create a new imaging study to upload patient radiographs."
            action={
              <Button icon={faPlus} onClick={() => setModalOpen(true)}>
                Create First Study
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2.5 pr-3 font-bold">Study Code</th>
                    <th className="py-2.5 pr-3 font-bold">Patient</th>
                    <th className="py-2.5 pr-3 font-bold">Modality & Part</th>
                    <th className="py-2.5 pr-3 font-bold">Images</th>
                    <th className="py-2.5 pr-3 font-bold">Study Date</th>
                    <th className="py-2.5 pr-3 font-bold">Status</th>
                    <th className="py-2.5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {studies.map((s) => (
                    <tr key={s._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-3 pr-3 font-mono text-xs text-palette-navy font-semibold">
                        <Link to={`/studies/${s._id}`} className="hover:underline">
                          {s.studyCode}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 text-xs font-medium text-palette-dark">
                        {s.patientId?.fullName} ({s.patientId?.patientCode})
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {s.modality} • {s.bodyPart}
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-dark">
                        {s.images?.length || 0} file(s)
                      </td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {new Date(s.studyDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge label={s.status} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/studies/${s._id}`}
                            className="p-1.5 rounded border border-palette-steel/40 hover:bg-palette-ice text-palette-dark text-xs transition-all hover:scale-105"
                            title="Open Study & Upload Images"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </Link>
                          {user?.role !== 'researcher' && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(s)}
                              className="p-1.5 rounded border border-palette-steel/40 hover:bg-red-50 text-red-700 text-xs transition-all hover:scale-105"
                              title="Delete Study"
                            >
                              <FontAwesomeIcon icon={faTrash} />
                            </button>
                          )}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Imaging Study">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Patient *</label>
            <select
              value={form.patientId}
              onChange={(e) => setForm({ ...form, patientId: e.target.value })}
              className={INPUT_CLASS}
              required
            >
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.fullName} ({p.patientCode})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Modality</label>
              <select
                value={form.modality}
                onChange={(e) => setForm({ ...form, modality: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="X-Ray">X-Ray</option>
                <option value="CT">CT</option>
                <option value="MRI">MRI</option>
                <option value="DXA">DXA</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                Study Date
              </label>
              <input
                type="date"
                value={form.studyDate}
                onChange={(e) => setForm({ ...form, studyDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Body Part *</label>
            <input
              type="text"
              value={form.bodyPart}
              onChange={(e) => setForm({ ...form, bodyPart: e.target.value })}
              placeholder="e.g., Distal Radius, Femur, Lumbar Spine"
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">
              Clinical Indication
            </label>
            <textarea
              rows={2}
              value={form.clinicalIndication}
              onChange={(e) => setForm({ ...form, clinicalIndication: e.target.value })}
              placeholder="Reason for imaging..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Study
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Imaging Study"
        message={`Delete study ${deleteTarget?.studyCode} and all uploaded images?`}
        confirmLabel="Delete Study"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
