import axios from "axios";

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error?.message;

    if (typeof message === "string" && message.length > 0) {
      return message;
    }

    if (error.code === "ECONNABORTED") {
      return "Sunucu yanıt vermedi. Lütfen tekrar deneyin.";
    }

    if (!error.response) {
      return "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.";
    }
  }

  return "Bir hata oluştu. Lütfen tekrar deneyin.";
}
