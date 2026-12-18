import { isAxiosError } from "axios";

export const NOT_IMPLEMENTED_MESSAGE = "Cette fonctionnalité n’est pas encore disponible.";

type ErrorPayload = {
  error?: { code?: string; message?: string };
};

export const isNotImplementedError = (error: unknown): boolean => {
  if (!isAxiosError(error)) return false;
  const payload = error.response?.data as ErrorPayload | undefined;
  return error.response?.status === 501 || payload?.error?.code === "NOT_IMPLEMENTED";
};

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isNotImplementedError(error)) return NOT_IMPLEMENTED_MESSAGE;
  if (isAxiosError(error)) {
    const payload = error.response?.data as ErrorPayload | undefined;
    const message = payload?.error?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
};
