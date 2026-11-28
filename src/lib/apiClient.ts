export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

type ApiRequestInit = Omit<RequestInit, "body"> & {
  body?: BodyInit | null;
  json?: unknown;
};

export async function requestJson<T = unknown>(
  input: RequestInfo | URL,
  init: ApiRequestInit = {},
) {
  const headers = new Headers(init.headers);
  let body = init.body;

  if ("json" in init) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }

  const response = await fetch(input, {
    ...init,
    headers,
    body,
  });
  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      data && typeof data === "object"
        ? String(
            (data as { message?: unknown; error?: unknown }).message ??
              (data as { error?: unknown }).error ??
              `Request failed with status ${response.status}`,
          )
        : `Request failed with status ${response.status}`;

    throw new ApiRequestError(message, response.status);
  }

  return data as T;
}
