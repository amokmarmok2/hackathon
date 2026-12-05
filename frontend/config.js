window.ECO_CONFIG = {
  API_BASE_URL:
    window.__ECO_API_URL__ ||
    (window.location.protocol === "file:"
      ? "http://localhost:8000/api"
      : `${window.location.protocol}//${window.location.hostname}:8000/api`),
};

