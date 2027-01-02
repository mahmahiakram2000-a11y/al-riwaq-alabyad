import Link from "next/link";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type SiteBreadcrumbProps = {
  items: BreadcrumbItem[];
  className?: string;
  ariaLabel?: string;
  separator?: string;
};

export function SiteBreadcrumb({
  items,
  className = "site-page-breadcrumb",
  ariaLabel = "مسار التصفح",
  separator = "←",
}: SiteBreadcrumbProps) {
  return (
    <nav aria-label={ariaLabel} className={className}>
      {items.map((item, index) => (
        <span key={item.href ?? item.label} className="inline-flex items-center">
          {index > 0 && <span aria-hidden="true" className="mx-2">{separator}</span>}
          {item.href ? (
            <Link href={item.href} aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</Link>
          ) : (
            <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
