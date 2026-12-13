
import React, {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export function isTimeOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const currentUser = authUser;

  const clearAuthSession = () => {
    setAuthUser(null);
    setAuthError('');
    localStorage.removeItem('jadwalprak_uid');
    localStorage.removeItem('jadwalprak_token');
    localStorage.removeItem('jadwalprak_user');
  };

  useEffect(() => {
    let cancelled = false;

    const validateSession = async () => {
      const token = localStorage.getItem('jadwalprak_token');

      if (!token) {
        clearAuthSession();
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const result = await response.json().catch(() => ({}));

        if (cancelled) return;

        if (response.status === 401) {
          clearAuthSession();
          return;
        }

        if (!response.ok) {
          setAuthError(
            result.message || 'Sesi belum dapat diverifikasi. Periksa koneksi lalu muat ulang.'
          );
          return;
        }

        if (!result.success || !result.data?.user) {
          clearAuthSession();
          return;
        }

        setAuthUser(result.data.user);
        setAuthError('');
        localStorage.setItem(
          'jadwalprak_user',
          JSON.stringify(result.data.user)
        );
        localStorage.setItem(
          'jadwalprak_uid',
          String(result.data.user.id_user)
        );
      } catch (error) {
        console.error('Session Validation Error:', error);
        if (!cancelled) {
          setAuthError(
            'Tidak dapat memverifikasi sesi. Periksa koneksi lalu muat ulang.'
          );
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    };

    validateSession();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return undefined;

    let cancelled = false;

    const revalidateSession = async () => {
      const token = localStorage.getItem('jadwalprak_token');
      if (!token) {
        clearAuthSession();
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (cancelled) return;

        if (response.status === 401) {
          clearAuthSession();
          return;
        }

        const result = await response.json().catch(() => ({}));
        if (response.ok && result.success && result.data?.user) {
          setAuthUser(result.data.user);
          localStorage.setItem(
            'jadwalprak_user',
            JSON.stringify(result.data.user)
          );
        } else if (!response.ok) {
          console.error(
            'Session Revalidation Error:',
            result.message || 'Sesi belum dapat diverifikasi.'
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Session Revalidation Error:', error);
        }
      }
    };

    const intervalId = window.setInterval(revalidateSession, 60_000);
    window.addEventListener('focus', revalidateSession);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', revalidateSession);
    };
  }, [currentUser?.id_user]);

  // Login menggunakan Express API
  const login = async (identifier, password) => {
    if (!identifier.trim() || !password) {
      return {
        ok: false,
        error: 'Email/NIM/NIP dan password wajib diisi.'
      };
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            identifier: identifier.trim(),
            password
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        return {
          ok: false,
          error: result.message || 'Login gagal.'
        };
      }

      const { token, user } = result.data;

      setAuthUser(user);
      setAuthError('');

      localStorage.setItem(
        'jadwalprak_uid',
        String(user.id_user)
      );

      localStorage.setItem(
        'jadwalprak_token',
        token
      );

      localStorage.setItem(
        'jadwalprak_user',
        JSON.stringify(user)
      );

      return {
        ok: true,
        user
      };
    } catch (error) {
      console.error('Login Error:', error);

      return {
        ok: false,
        error: 'Tidak dapat terhubung ke server JadwalPrak.'
      };
    }
  };

  // Logout pengguna
  const logout = async () => {
    const token = localStorage.getItem('jadwalprak_token');
    let warning = '';

    if (token) {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok && response.status !== 401) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.message || 'Server belum mengonfirmasi logout.');
        }
      } catch (error) {
        console.error('Logout Error:', error);
        warning = 'Sesi lokal sudah dihapus, tetapi server belum mengonfirmasi pencabutan sesi.';
      }
    }

    clearAuthSession();
    return { warning };
  };

  const value = {
    currentUser,
    authLoading,
    authError,
    login,
    logout
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);

  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }

  return ctx;
}
