import { useContext } from "react";
import { Language, translate } from "@/ui/i18n";
export function useCopy() {
  const vi = useContext(Language);
  return (vn: string, en?: string) => {
    if (en !== undefined) return vi ? vn : en;
    // A review may have been saved before the interface language changed.
    if (vn === "Chưa có link")
      return vi ? "Chưa có liên kết" : "No link provided";
    return translate(vn, vi);
  };
}
