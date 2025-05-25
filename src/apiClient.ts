const BASE_URL = import.meta.env.VITE_API_HOST || "https://w1hzx27wql.execute-api.us-east-1.amazonaws.com";

interface ApiErrorResponse {
  error: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorData: ApiErrorResponse | string;
    try {
      errorData = await response.json();
    } catch (e) {
      errorData = await response.text();
    }
    const errorMessage =
      typeof errorData === "string"
        ? errorData
        : errorData.error ||
          `API request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }
  if (response.status === 204) {
    // No Content
    return undefined as T;
  }
  // For health check, response is plain text "OK"
  if (response.headers.get("content-type")?.includes("text/plain")) {
    const text = await response.text();
    if (text === "OK") {
      return text as unknown as T;
    }
  }
  return response.json() as Promise<T>;
}

interface CreatePagePayload {
  prompt: string;
  existing?: string;
  url?: string; // Add url property for remix functionality
}

interface CreatePageResponse {
  slug: string;
}

export async function createPage(
  payload: CreatePagePayload,
  token: string
): Promise<CreatePageResponse> {
  const response = await fetch(`${BASE_URL}/createPage`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<CreatePageResponse>(response);
}

interface Generation {
  userId: string;
  "createdAt#slug": string;
  slug: string;
  prompt: string;
  status: "pending" | "done" | "failed";
  s3Path: string;
  // possibly more fields
}

interface ListGenerationsResponse {
  generations: Generation[];
  nextToken?: string;
}

export async function listGenerations(
  token: string,
  limit: number = 1000,
  lastEvaluatedKey?: string
): Promise<ListGenerationsResponse> {
  const queryParams = new URLSearchParams({ limit: String(limit) });
  if (lastEvaluatedKey) {
    queryParams.append("lastEvaluatedKey", lastEvaluatedKey);
  }
  const response = await fetch(`${BASE_URL}/listGenerations`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse<ListGenerationsResponse>(response);
}

export async function deleteGeneration(
  slug: string,
  token: string
): Promise<void> {
  const response = await fetch(`${BASE_URL}/deleteGeneration`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ slug }),
  });
  return handleResponse<void>(response);
}

interface CheckStatusResponse {
  status: "pending" | "done" | "failed" | "unknown";
  error?: string; // if status is unknown
}

export async function checkStatus(slug: string): Promise<CheckStatusResponse> {
  const queryParams = new URLSearchParams({ slug });
  const response = await fetch(
    `${BASE_URL}/checkStatus?${queryParams.toString()}`,
    {
      method: "GET",
    }
  );
  return handleResponse<CheckStatusResponse>(response);
}

interface UserInfo {
  sub: string; // Cognito user ID
  email: string;
  name: string;
  "cognito:username": string;
  given_name: string;
  family_name: string;
}

export async function getMe(token: string): Promise<UserInfo> {
  const response = await fetch(`${BASE_URL}/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse<UserInfo>(response);
}

export async function health(): Promise<string> {
  const response = await fetch(`${BASE_URL}/health`, {
    method: "GET",
  });
  // The health endpoint returns plain text "OK" on success
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      errorText || `API request failed with status ${response.status}`
    );
  }
  return response.text();
}
