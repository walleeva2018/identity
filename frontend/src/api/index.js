import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 90000, // Gemini vision can be slow
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.error || err.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

export const authAPI = {
  lookup:   (query)              => api.post('/auth/lookup', { query }),
  register: (personalInfo, applicationInfo, imageB64, imageMime) => api.post('/auth/register', { personalInfo, applicationInfo, imageB64, imageMime }),
  verify:   (query, imageB64, imageMime)        => api.post('/auth/verify',   { query, imageB64, imageMime }),
};

export const adminAPI = {
  getStats:        ()        => api.get('/admin/stats'),
  getFingerprints: (params)  => api.get('/admin/fingerprints', { params }),
  getFingerprint:  (fpId)    => api.get(`/admin/fingerprints/${fpId}`),
  getVerifications:(params)  => api.get('/admin/verifications', { params }),
};

export default api;
