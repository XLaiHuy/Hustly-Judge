"use client";
import { createContext, useContext } from "react";
import { judgeWords } from "@/features/judge-engine/judgeWords";
import { dictionary } from "@/lib/vi";
export const Language = createContext(false);
export function translate(value: string, vi: boolean): string {
  if (typeof value !== "string") return value;
  if (Object.hasOwn(judgeWords, value)) return judgeWords[value][vi ? 0 : 1];
  if (vi && Object.hasOwn(dictionary, value)) return dictionary[value];
  if (value.startsWith("Đã đủ Top ") && !vi)
    return value.replace("Đã đủ Top ", "Selection full · Top ");
  if (value.includes(" / Too many")) return value.split(" / ")[vi ? 0 : 1];
  if (value.includes(" · "))
    return value
      .split(" · ")
      .map((part) => translate(part, vi))
      .join(" · ");
  if (!vi) return value === "Finished" ? "Completed" : value;
  const key = value.trim();
  if (key.endsWith("*")) return translate(key.slice(0, -1), true) + "*";
  if (key.startsWith("Please complete "))
    return (
      "Vui lòng hoàn tất " +
      key
        .slice(16)
        .split(", ")
        .map((x) => translate(x, true))
        .join(", ")
    );
  for (const prefix of ["Attached ·", "Registration · Closes", "Please answer"])
    if (key.startsWith(prefix + " "))
      return dictionary[prefix] + " " + key.slice(prefix.length + 1);
  const metric = key.match(
    /^(?:(.+) · )?(\d+) (views|applications|pool teams|submissions)$/,
  );
  if (metric)
    return (
      (metric[1] ? translate(metric[1], true) + " · " : "") +
      metric[2] +
      " " +
      dictionary[metric[3]]
    );
  if (Object.hasOwn(dictionary, key)) return dictionary[key];
  return value;
}
export function useT() {
  const vi = useContext(Language);
  return (key: string) => translate(key, vi);
}
export function T({ s }: { s: string }) {
  return useT()(s);
}
