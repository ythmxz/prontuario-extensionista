import type { ReactNode } from "react";
import { StatCard } from "@/components/AppShell";

export default function Card({
  title,
  value,
  color,
}: {
  title: ReactNode;
  value: ReactNode;
  color?: string;
}) {
  return <StatCard title={title} value={value} accentColor={color} />;
}
