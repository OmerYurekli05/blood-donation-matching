import { beforeEach } from "vitest";
import i18n from "@/i18n";

beforeEach(async () => {
  if (i18n.language !== "tr") {
    await i18n.changeLanguage("tr");
  }
});
