import { isAxiosError } from "axios";
import i18n from "@/i18n";

export const NOT_IMPLEMENTED_MESSAGE = "Cette fonctionnalité n’est pas encore disponible.";

export const getComingSoonMessage = (): string =>
  i18n.t("common.comingSoon", { defaultValue: "Bientôt disponible" });

export const isNotImplementedError = (error: unknown): boolean => {
  if (!isAxiosError(error)) return false;
  const payload = error.response?.data as { error?: { code?: string } } | undefined;
  return error.response?.status === 501 || payload?.error?.code === "NOT_IMPLEMENTED";
};

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isNotImplementedError(error)) return getComingSoonMessage();
  if (isAxiosError(error)) {
    const payload = error.response?.data as { error?: { message?: string } | string; message?: string } | undefined;
    const message =
      typeof payload?.error === "string"
        ? payload.error
        : payload?.error?.message ?? payload?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
};
