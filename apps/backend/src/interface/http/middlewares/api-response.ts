type ApiMeta = {
  requestId: string;
  timestamp: string;
};

export function ok<T>(data: T) {
  return {
    success: true as const,
    meta: baseMeta(),
    data
  };
}

export function fail(code: string, message: string, details?: unknown) {
  return {
    success: false as const,
    meta: baseMeta(),
    error: {
      code,
      message,
      details
    }
  };
}

function baseMeta(): ApiMeta {
  return {
    requestId: crypto.randomUUID(),
    timestamp: new Date().toISOString()
  };
}

