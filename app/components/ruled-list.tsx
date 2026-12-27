import type { ReactNode } from "react";
import "./ruled-list.css";

export function RuledList({ children }: { children: ReactNode }) {
  return <ul className="ruled-list">{children}</ul>;
}
