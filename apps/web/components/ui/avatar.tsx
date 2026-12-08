import * as React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  fallback: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "size-9 text-sm",
  md: "size-10 text-sm",
  lg: "size-11 text-base",
};

function Avatar({ fallback, size = "md", className, ...props }: AvatarProps) {
  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-primary/12 font-bold text-primary dark:bg-primary/20 dark:text-blue-300",
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {fallback}
    </div>
  );
}

export { Avatar };
