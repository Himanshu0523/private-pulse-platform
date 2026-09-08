import { useState, useCallback } from 'react';
import axios from '@/services/axios';

export default function DataExportButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleExport = useCallback(async () => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await axios.get('/api/users/me/export', {
        responseType: 'blob',
      });

      // Create a download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      // Extract filename from Content-Disposition header or use default
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'pulse_data_export.zip';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?(.+?)"?$/);
        if (match) filename = match[1];
      }

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setSuccess(true);
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError('Failed to export data. Please try again.');
      console.error('[Data Export Error]:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div>
      <button
        onClick={handleExport}
        disabled={loading}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 20px',
          borderRadius: '8px',
          border: '1px solid rgba(99,102,241,0.3)',
          background: 'rgba(99,102,241,0.1)',
          color: '#a5b4fc',
          cursor: loading ? 'not-allowed' : 'pointer',
          fontSize: '13px',
          fontWeight: '500',
          opacity: loading ? 0.6 : 1,
          transition: 'all 0.2s ease',
        }}
      >
        {loading ? (
          <>
            <span
              style={{
                width: '14px',
                height: '14px',
                border: '2px solid rgba(165,180,252,0.3)',
                borderTop: '2px solid #a5b4fc',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                display: 'inline-block',
              }}
            />
            Exporting...
          </>
        ) : (
          <>📦 Download My Data</>
        )}
      </button>

      {success && (
        <p
          style={{
            color: '#22c55e',
            fontSize: '12px',
            marginTop: '8px',
          }}
        >
          ✓ Data export downloaded successfully.
        </p>
      )}

      {error && (
        <p
          style={{
            color: '#ef4444',
            fontSize: '12px',
            marginTop: '8px',
          }}
        >
          {error}
        </p>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
