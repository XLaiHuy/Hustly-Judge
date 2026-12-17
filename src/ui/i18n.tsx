"use client";
import { createContext, useContext } from "react";
import { dictionary } from "@/lib/vi";
export const Language = createContext(false);
export function translate(value: string, vi: boolean): string {
  if (typeof value !== "string") return value;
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
