const BASE_URL = "https://api.kie.ai/api/v1";

function getApiKey(): string {
  const key = process.env.KIE_AI_API_KEY;
  if (!key) throw new Error("KIE_AI_API_KEY environment variable is required");
  return key;
}

function headers(): Record<string, string> {
  return {
    Authorization: `Bearer ${getApiKey()}`,
    "Content-Type": "application/json",
  };
}

export interface CreateTaskResponse {
  code: number;
  msg: string;
  data: { taskId: string };
}

export interface TaskStatusResponse {
  code: number;
  msg: string;
  data: {
    taskId: string;
    model: string;
    state: "waiting" | "queuing" | "generating" | "success" | "fail";
    param: string;
    resultJson: string;
    failCode: string;
    failMsg: string;
    costTime: number;
    completeTime: number;
    createTime: number;
    updateTime: number;
    progress?: number;
  };
}

export interface CreditResponse {
  code: number;
  msg: string;
  data: number; // plain integer per docs.kie.ai/common-api/get-account-credits.md, NOT { credit }
}

export async function createTask(
  model: string,
  input: Record<string, unknown>,
  callBackUrl?: string
): Promise<CreateTaskResponse> {
  const body: Record<string, unknown> = { model, input };
  if (callBackUrl) body.callBackUrl = callBackUrl;

  const res = await fetch(`${BASE_URL}/jobs/createTask`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreateTaskResponse>;
}

export async function getTaskStatus(
  taskId: string
): Promise<TaskStatusResponse> {
  const res = await fetch(
    `${BASE_URL}/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`,
    { headers: headers() }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<TaskStatusResponse>;
}

export async function getCredit(): Promise<CreditResponse> {
  const res = await fetch(`${BASE_URL}/chat/credit`, {
    headers: headers(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreditResponse>;
}

// Polling helper — waits for task completion
export async function waitForTask(
  taskId: string,
  maxWaitMs = 600000,
  intervalMs = 3000
): Promise<TaskStatusResponse> {
  const start = Date.now();

  while (Date.now() - start < maxWaitMs) {
    const status = await getTaskStatus(taskId);

    if (status.data.state === "success" || status.data.state === "fail") {
      return status;
    }

    await new Promise((r) => setTimeout(r, intervalMs));

    // Back off after 30s
    if (Date.now() - start > 30000 && intervalMs < 10000) {
      intervalMs = Math.min(intervalMs * 1.5, 10000);
    }
  }

  throw new Error(`Task ${taskId} timed out after ${maxWaitMs}ms`);
}

// GPT-4o Image-specific endpoints
export async function gpt4oImageGenerate(
  input: Record<string, unknown>
): Promise<CreateTaskResponse> {
  const res = await fetch(`${BASE_URL}/gpt4o-image/generate`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai GPT-4o Image API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreateTaskResponse>;
}

export async function gpt4oImageGetStatus(
  taskId: string
): Promise<TaskStatusResponse> {
  const res = await fetch(
    `${BASE_URL}/gpt4o-image/record-info?taskId=${encodeURIComponent(taskId)}`,
    { headers: headers() }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai GPT-4o Image API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<TaskStatusResponse>;
}

// Veo3 dedicated endpoints (NOT routed through the generic /jobs/createTask flow)
export async function veo3Generate(
  input: Record<string, unknown>
): Promise<CreateTaskResponse> {
  const res = await fetch(`${BASE_URL}/veo/generate`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Veo3 API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreateTaskResponse>;
}

export async function veo3GetRecordInfo(
  taskId: string
): Promise<TaskStatusResponse> {
  const res = await fetch(
    `${BASE_URL}/veo/record-info?taskId=${encodeURIComponent(taskId)}`,
    { headers: headers() }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Veo3 API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<TaskStatusResponse>;
}

export async function veo3Get1080p(
  taskId: string,
  index?: number
): Promise<{ code: number; msg: string; data: unknown }> {
  const params = new URLSearchParams({ taskId });
  if (index !== undefined) params.set("index", String(index));

  const res = await fetch(`${BASE_URL}/veo/get-1080p-video?${params.toString()}`, {
    headers: headers(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Veo3 API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<{ code: number; msg: string; data: unknown }>;
}

export async function veo3Get4k(
  taskId: string,
  index?: number,
  callBackUrl?: string
): Promise<{ code: number; msg: string; data: unknown }> {
  const body: Record<string, unknown> = { taskId };
  if (index !== undefined) body.index = index;
  if (callBackUrl) body.callBackUrl = callBackUrl;

  const res = await fetch(`${BASE_URL}/veo/get-4k-video`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Veo3 API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<{ code: number; msg: string; data: unknown }>;
}

export async function veo3Extend(
  input: Record<string, unknown>
): Promise<CreateTaskResponse> {
  const res = await fetch(`${BASE_URL}/veo/extend`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Veo3 API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreateTaskResponse>;
}

// Runway Aleph dedicated endpoints (video-to-video; separate from /runway/generate)
export async function alephGenerate(
  input: Record<string, unknown>
): Promise<CreateTaskResponse> {
  const res = await fetch(`${BASE_URL}/aleph/generate`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Aleph API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreateTaskResponse>;
}

export async function alephGetRecordInfo(
  taskId: string
): Promise<TaskStatusResponse> {
  const res = await fetch(
    `${BASE_URL}/aleph/record-info?taskId=${encodeURIComponent(taskId)}`,
    { headers: headers() }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Aleph API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<TaskStatusResponse>;
}

// Common API: convert a kie.ai file URL into a temporary direct-download link
export async function getDownloadUrl(
  url: string
): Promise<{ code: number; msg: string; data: string }> {
  const res = await fetch(`${BASE_URL}/common/download-url`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ url }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Common API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<{ code: number; msg: string; data: string }>;
}

// Runway-specific endpoints
export async function runwayGenerate(
  input: Record<string, unknown>
): Promise<CreateTaskResponse> {
  const res = await fetch(`${BASE_URL}/runway/generate`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Runway API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<CreateTaskResponse>;
}

export async function runwayGetStatus(
  taskId: string
): Promise<TaskStatusResponse> {
  const res = await fetch(
    `${BASE_URL}/runway/record-detail?taskId=${encodeURIComponent(taskId)}`,
    { headers: headers() }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Kie.ai Runway API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<TaskStatusResponse>;
}
