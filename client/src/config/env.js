const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL

export const API_BASE_URL =
  configuredApiBaseUrl === 'relative'
    ? ''
    : configuredApiBaseUrl === undefined
      ? 'http://localhost:5000'
      : configuredApiBaseUrl
