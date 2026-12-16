
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// --------------------------------------------------
// TOKEN MANAGEMENT
// --------------------------------------------------

export function getToken() {
  return localStorage.getItem("little_date_token");
}

export function saveToken(token) {
  localStorage.setItem("little_date_token", token);
}
export function removeToken() {
  localStorage.removeItem("little_date_token");
}


// --------------------------------------------------
// API REQUEST HANDLER
// --------------------------------------------------

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const headers = {
    ...options.headers,
  };

  // Set JSON content type when sending a normal request body.
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  // Attach authentication token when available.
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Unable to connect to LoveNote. Please check that the backend server is running."
    );
  }

  // Handle empty responses.
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";

  let data;

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    data = await response.text().catch(() => "");
  }

  // Handle API errors.
  if (!response.ok) {
    let errorMessage = "Something went wrong. Please try again.";

    if (typeof data === "string" && data.trim()) {
      errorMessage = data;
    } else if (Array.isArray(data.detail)) {
      errorMessage = data.detail
        .map((item) => item.msg || "Invalid input.")
        .join(" ");
    } else if (typeof data.detail === "string") {
      errorMessage = data.detail;
    } else if (typeof data.message === "string") {
      errorMessage = data.message;
    }

    throw new Error(errorMessage);
  }

  return data;
}
