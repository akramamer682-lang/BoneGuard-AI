import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ThemeSwitcher } from '../components/common/ThemeSwitcher';
import { AppRouter } from '../routes/AppRouter';
import { MedicalImageViewer } from '../components/viewer/MedicalImageViewer';
import { authService } from '../services/auth.service';

vi.mock('../services/auth.service', () => ({
  authService: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('BoneGuard AI Frontend Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users to login page', async () => {
    authService.getMe.mockRejectedValue(new Error('Unauthorized'));

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <AppRouter />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Clinician Sign In/i)).toBeInTheDocument();
    });
  });

  it('submits login form and navigates to dashboard', async () => {
    authService.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authService.login.mockResolvedValue({
      user: { _id: 'u1', fullName: 'Dr. Clara', email: 'clara@test.org', role: 'doctor' },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <AppRouter />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByPlaceholderText('clinician@boneguard.local')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText('clinician@boneguard.local'), {
      target: { value: 'clara@test.org' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'clara@test.org',
        password: 'Password123',
      });
    });
  });

  it('renders MedicalImageViewer with overlay toggles and side-by-side compare', () => {
    render(
      <MedicalImageViewer
        imageUrl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        naturalWidth={512}
        naturalHeight={512}
        detections={[
          { id: 'd1', label: 'Cortical Defect', confidence: 0.9, bbox: { x: 100, y: 100, width: 80, height: 80 } },
        ]}
        segmentation={{
          maskData: {
            regions: [{ label: 'Cortical Mask', color: '#5483B3', polygon: [[100, 100], [180, 100], [180, 180]] }],
          },
        }}
        explainability={{
          heatmapData: {
            hotspots: [{ xNorm: 0.5, yNorm: 0.5, radiusNorm: 0.15, intensity: 0.9 }],
          },
        }}
      />
    );

    expect(screen.getByRole('button', { name: /Detections/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Segmentation/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Grad-CAM/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Compare/i }));
    expect(screen.getByText(/Original Radiograph/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Overlay View/i)).toBeInTheDocument();
  });

  it('switches themes between Original and Holst and persists selection in localStorage', () => {
    window.localStorage.removeItem('boneguard_theme');
    document.documentElement.removeAttribute('data-theme');

    render(
      <ThemeProvider>
        <ThemeSwitcher />
      </ThemeProvider>
    );

    expect(document.documentElement.getAttribute('data-theme')).toBe('original');

    const trigger = screen.getByTestId('theme-switcher-button');
    fireEvent.click(trigger);

    const holstOption = screen.getByTestId('theme-option-holst');
    fireEvent.click(holstOption);

    expect(document.documentElement.getAttribute('data-theme')).toBe('holst');
    expect(window.localStorage.getItem('boneguard_theme')).toBe('holst');
  });
});
