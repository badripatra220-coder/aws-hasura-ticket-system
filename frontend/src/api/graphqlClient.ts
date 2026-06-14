import { authenticatedFetch } from './sessionClient';

interface GraphqlError {
  message: string;
  extensions?: { code?: string };
}

interface GraphqlPayload<T> {
  data?: T;
  errors?: GraphqlError[];
}

export class ApiError extends Error {
  constructor(message: string, public readonly code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
  }
}

export async function graphqlRequest<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await authenticatedFetch('/v1/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });

  let payload: GraphqlPayload<T>;
  try {
    payload = await response.json() as GraphqlPayload<T>;
  } catch {
    throw new ApiError(`The API returned HTTP ${response.status} instead of JSON.`, 'INVALID_RESPONSE');
  }

  if (!response.ok || payload.errors?.length) {
    const first = payload.errors?.[0];
    throw new ApiError(first?.message ?? `The API request failed with HTTP ${response.status}.`, first?.extensions?.code ?? 'GRAPHQL_ERROR');
  }

  if (!payload.data) throw new ApiError('The API returned no data.', 'EMPTY_RESPONSE');
  return payload.data;
}
