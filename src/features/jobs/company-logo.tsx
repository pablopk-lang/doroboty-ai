import { companyInitials } from "@/features/jobs/company-logos";
import type { Company } from "@/features/jobs/types";
import { cn } from "@/lib/utils";

/**
 * Company identity as a Ciepły terminal avatar (`.ct-avatar`, v1.32): initials only, never a coloured
 * logo, because colour carries meaning in this system. The company name next to it is the accessible text.
 */
export function CompanyLogo({
  company,
  size = "default",
}: {
  company: Pick<Company, "name" | "slug" | "logoUrl">;
  size?: "default" | "large";
}) {
  return (
    <span
      aria-hidden="true"
      data-company-logo={company.slug}
      className={cn("ct-avatar", size === "large" && "app-avatar--lg")}
    >
      {companyInitials(company.name)}
    </span>
  );
}
