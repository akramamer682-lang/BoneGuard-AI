import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus,
  faSearch,
  faEdit,
  faTrash,
  faEye,
  faUserInjured,
} from '@fortawesome/free-solid-svg-icons';
import { patientService } from '../../services/patient.service';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState, LoadingSpinner } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';

const INITIAL_FORM = {
  fullName: '',
  dateOfBirth: '',
  gender: 'unspecified',
  phone: '',
  email: '',
  emergencyContact: '',
  medicalNotes: '',
};

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all';

export function PatientsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [patients, setPatients] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [genderFilter, setGenderFilter] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'new');
  const [editingPatient, setEditingPatient] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await patientService.list({
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        gender: genderFilter || undefined,
      });
      setPatients(res.patients || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, genderFilter, showToast]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const openCreateModal = () => {
    setEditingPatient(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setForm({
      fullName: patient.fullName || '',
      dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.slice(0, 10) : '',
      gender: patient.gender || 'unspecified',
      phone: patient.contactInformation?.phone || '',
      email: patient.contactInformation?.email || '',
      emergencyContact: patient.contactInformation?.emergencyContact || '',
      medicalNotes: patient.medicalNotes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      fullName: form.fullName,
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      contactInformation: {
        phone: form.phone,
        email: form.email,
        emergencyContact: form.emergencyContact,
      },
      medicalNotes: form.medicalNotes,
    };

    try {
      if (editingPatient) {
        await patientService.update(editingPatient._id, payload);
        showToast('Patient record updated.', 'success');
      } else {
        await patientService.create(payload);
        showToast('New patient registered.', 'success');
      }
      setModalOpen(false);
      if (searchParams.get('action')) setSearchParams({});
      fetchPatients();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await patientService.remove(deleteTarget._id);
      showToast('Patient record deleted.', 'success');
      setDeleteTarget(null);
      fetchPatients();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card
        title="Patient Directory"
        subtitle="Manage patient records, medical history, and linked imaging studies"
        actions={
          <Button icon={faPlus} onClick={openCreateModal}>
            Add Patient
          </Button>
        }
      >
        {/* Filters */}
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
              placeholder="Search by patient name or code..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
            />
          </div>
          <select
            value={genderFilter}
            onChange={(e) => {
              setGenderFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
          >
            <option value="">All Genders</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
            <option value="unspecified">Unspecified</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading patients..." />
        ) : patients.length === 0 ? (
          <EmptyState
            icon={faUserInjured}
            title="No patient records found"
            description="Add a new patient or adjust your search criteria."
            action={
              <Button icon={faPlus} onClick={openCreateModal}>
                Register First Patient
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                    <th className="py-2.5 pr-3 font-bold">Patient Code</th>
                    <th className="py-2.5 pr-3 font-bold">Full Name</th>
                    <th className="py-2.5 pr-3 font-bold">DOB</th>
                    <th className="py-2.5 pr-3 font-bold">Gender</th>
                    <th className="py-2.5 pr-3 font-bold">Contact</th>
                    <th className="py-2.5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-steel/20">
                  {patients.map((p) => (
                    <tr key={p._id} className="hover:bg-palette-ice/30 transition-colors">
                      <td className="py-3 pr-3 font-mono text-xs text-palette-navy font-semibold">
                        <Link to={`/patients/${p._id}`} className="hover:underline">
                          {p.patientCode}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 font-medium text-palette-dark">{p.fullName}</td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3 pr-3 capitalize text-xs text-palette-steel">{p.gender}</td>
                      <td className="py-3 pr-3 text-xs text-palette-steel">
                        {p.contactInformation?.phone || p.contactInformation?.email || '—'}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/patients/${p._id}`}
                            className="p-1.5 rounded border border-palette-steel/40 hover:bg-palette-ice text-palette-dark text-xs transition-all hover:scale-105"
                            title="View Details"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded border border-palette-steel/40 hover:bg-palette-ice text-palette-navy text-xs transition-all hover:scale-105"
                            title="Edit Patient"
                          >
                            <FontAwesomeIcon icon={faEdit} />
                          </button>
                          {user?.role !== 'researcher' && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="p-1.5 rounded border border-palette-steel/40 hover:bg-red-50 text-red-700 text-xs transition-all hover:scale-105"
                              title="Delete Patient"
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

      {/* Create / Edit Patient Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPatient ? 'Edit Patient Record' : 'Register New Patient'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Full Name *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={INPUT_CLASS}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                Date of Birth *
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="unspecified">Unspecified</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">
              Emergency Contact
            </label>
            <input
              type="text"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">
              Medical Notes
            </label>
            <textarea
              rows={3}
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingPatient ? 'Save Changes' : 'Create Patient'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Patient Record"
        message={`Are you sure you want to permanently delete ${deleteTarget?.fullName} (${deleteTarget?.patientCode}) and all associated imaging studies, analyses, and reports?`}
        confirmLabel="Delete Patient"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
