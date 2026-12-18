import { useContext } from "react";
import { Language, translate } from "@/ui/i18n";
export function useCopy() {
  const vi = useContext(Language);
  return (vn: string, en?: string) =>
    en === undefined ? translate(vn, vi) : vi ? vn : en;
}
