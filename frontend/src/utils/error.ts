import axios from 'axios';
import type { ApiError, ProblemDetails } from '../types/auth';

function isProblemDetails(value: unknown): value is ProblemDetails {
  return typeof value === 'object' && value !== null;
}

export function parseApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data: unknown = error.response?.data;

    if (!error.response) {
      return {
        status: 0,
        title: 'Connection error',
        message:
          'Unable to reach the server. Please check that the API is running and try again.',
        fieldErrors: {},
      };
    }

    if (isProblemDetails(data)) {
      const fieldErrors =
        data.errors && typeof data.errors === 'object' ? data.errors : {};

      const title =
        typeof data.title === 'string' && data.title.trim().length > 0
          ? data.title
          : 'Request failed';

      const message =
        typeof data.detail === 'string' && data.detail.trim().length > 0
          ? data.detail
          : title;

      return {
        status,
        title,
        message,
        fieldErrors,
      };
    }

    if (typeof data === 'string' && data.trim().length > 0) {
      return {
        status,
        title: 'Request failed',
        message: data,
        fieldErrors: {},
      };
    }

    return {
      status,
      title: 'Request failed',
      message: error.message || 'An unexpected error occurred.',
      fieldErrors: {},
    };
  }

  if (error instanceof Error) {
    return {
      status: 0,
      title: 'Unexpected error',
      message: error.message,
      fieldErrors: {},
    };
  }

  return {
    status: 0,
    title: 'Unexpected error',
    message: 'An unexpected error occurred. Please try again.',
    fieldErrors: {},
  };
}
