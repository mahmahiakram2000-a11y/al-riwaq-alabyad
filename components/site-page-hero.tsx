import type { ReactNode } from "react";

type SitePageHeroProps = {
  children: ReactNode;
  className?: string;
  as?: "header" | "section";
};

export function SitePageHero({ children, className = "", as = "header" }: SitePageHeroProps) {
  const Tag = as;
  return <Tag className={className}>{children}</Tag>;
}
