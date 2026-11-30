import { ZoomControl } from "react-leaflet";
import { useTranslation } from "react-i18next";

export default function MapZoomControl() {
  const { t, i18n } = useTranslation();

  return (
    <ZoomControl
      key={i18n.resolvedLanguage}
      position="topleft"
      zoomInTitle={t("map.zoomIn")}
      zoomOutTitle={t("map.zoomOut")}
    />
  );
}
