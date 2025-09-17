// Centralized API base and helpers
export const API_BASE = (import.meta as any).env?.VITE_API_BASE || '/api';
export const API = {
  students: `${API_BASE.replace(/\/$/, '')}/students`,
  train: `${API_BASE.replace(/\/$/, '')}/train`,
  predict: `${API_BASE.replace(/\/$/, '')}/predict`,
  regenerate: `${API_BASE.replace(/\/$/, '')}/regenerate_dataset`,
  health: `/health`,
};
