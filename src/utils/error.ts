const NETWORK_ERROR_PATTERN =
    /failed to fetch|load failed|networkerror|network error|econnrefused|err_connection_refused/i;
const TIMEOUT_ERROR_PATTERN = /timeout|etimedout/i;
const TECHNICAL_PREFIX_PATTERN =
    /^(typeerror|syntaxerror|referenceerror|rangeerror|urierror|evalerror|axioserror|error):/i;

const CONNECTION_ERROR_MESSAGE =
    'Unable to connect to the server. Please check your connection and try again.';
const TIMEOUT_ERROR_MESSAGE = 'The request took too long. Please try again.';

function normalizeMessage(raw: unknown): string | undefined {
    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    if (!trimmed) return undefined;

    if (NETWORK_ERROR_PATTERN.test(trimmed)) {
        return CONNECTION_ERROR_MESSAGE;
    }
    if (TIMEOUT_ERROR_PATTERN.test(trimmed)) {
        return TIMEOUT_ERROR_MESSAGE;
    }
    if (
        trimmed.startsWith('<') ||
        TECHNICAL_PREFIX_PATTERN.test(trimmed) ||
        /\n\s+at\s+/.test(trimmed) ||
        /^internal server error$/i.test(trimmed)
    ) {
        return undefined;
    }

    return trimmed;
}

function extractDataMessage(data: unknown): string | undefined {
    if (typeof data === 'string') {
        return normalizeMessage(data);
    }
    if (data && typeof data === 'object') {
        const obj = data as { message?: unknown; error?: unknown };
        return normalizeMessage(obj.message) ?? normalizeMessage(obj.error);
    }
    return undefined;
}

/**
 * Extracts a customer-friendly error message from RTK Query, Axios, or standard Error objects.
 */
export function getErrorMessage(
    error: unknown,
    fallback = 'Something went wrong. Please try again.'
): string {
    if (!error) return fallback;

    if (typeof error === 'string') {
        return normalizeMessage(error) ?? fallback;
    }

    if (typeof error === 'object') {
        const err = error as {
            status?: string | number;
            data?: unknown;
            response?: { status?: number; data?: unknown };
            message?: unknown;
            error?: unknown;
        };

        if (err.status === 'FETCH_ERROR') {
            return CONNECTION_ERROR_MESSAGE;
        }
        if (err.status === 'TIMEOUT_ERROR') {
            return TIMEOUT_ERROR_MESSAGE;
        }
        if (err.status === 'PARSING_ERROR') {
            return fallback;
        }

        const dataMessage =
            extractDataMessage(err.data) ?? extractDataMessage(err.response?.data);
        if (dataMessage) {
            return dataMessage;
        }

        const directMessage =
            normalizeMessage(err.message) ?? normalizeMessage(err.error);
        if (directMessage) {
            return directMessage;
        }
    }

    return fallback;
}
