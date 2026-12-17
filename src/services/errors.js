/**
 * Every failed request is converted into an ApiError so pages can react
 * by status code without knowing anything about Axios.
 */
export class ApiError extends Error {
  constructor({ message, status = 0, errors = {}, data = null, isNetwork = false }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors // { field: 'first message' }
    this.data = data
    this.isNetwork = isNetwork
  }

  get isValidation() { return this.status === 422 }
  get isUnauthenticated() { return this.status === 401 }
  get isForbidden() { return this.status === 403 }
  get isNotFound() { return this.status === 404 }
  get isConflict() { return this.status === 409 }
  get isSessionExpired() { return this.status === 419 }
  get isServer() { return this.status >= 500 }
}

const FRIENDLY = {
  400: 'The request could not be processed.',
  401: 'Please sign in to continue.',
  403: 'You do not have permission to do that.',
  404: 'We could not find what you were looking for.',
  409: 'This action conflicts with the current state. Refresh and try again.',
  413: 'The file is too large.',
  419: 'Your session has expired. Please sign in again.',
  422: 'Please correct the highlighted fields.',
  429: 'Too many requests. Please wait a moment and try again.',
}

/** Laravel sends { errors: { field: ['msg', ...] } }; keep the first message per field. */
function flattenErrors(errors) {
  if (!errors || typeof errors !== 'object') return {}
  return Object.fromEntries(
    Object.entries(errors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]),
  )
}

export function normalizeError(error) {
  if (error instanceof ApiError) return error

  // Request was never answered: offline, DNS, CORS, timeout.
  if (!error?.response) {
    const timeout = error?.code === 'ECONNABORTED'
    return new ApiError({
      message: timeout
        ? 'The server took too long to respond. Please try again.'
        : 'Cannot reach the server. Check your connection and try again.',
      isNetwork: true,
    })
  }

  const { status, data } = error.response
  const body = data && typeof data === 'object' && !(data instanceof Blob) ? data : {}

  let message
  if (status >= 500) {
    // Never surface stack traces or exception text from the server.
    message = 'Something went wrong on our side. Please try again in a moment.'
  } else {
    message = (typeof body.message === 'string' && body.message.trim()) || FRIENDLY[status] || 'Request failed.'
    if (status === 422 && body.errors && /given data was invalid/i.test(message)) message = FRIENDLY[422]
  }

  return new ApiError({ message, status, errors: flattenErrors(body.errors), data: body })
}
