// Public website content. Only the business details for now; news and pages come with the
// data model (KICKOFF step 2).

/** `settings/site`: the business details shown in the header, footer and contact page. */
export interface SiteSettings {
  /** Trading name, as on the logo. */
  name: string;
  /** Registered name and legal form, for the footer and the privacy policy. */
  legalName: string;
  street: string;
  postcode: string;
  town: string;
  phone: string;
  /** Not known yet at kickoff; empty until the owner sends it. */
  email: string;
  published: boolean;
}

/** `tel:` link for a Slovenian phone number written with spaces or slashes. */
export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("00")) return `tel:+${digits.slice(2)}`;
  if (digits.startsWith("0")) return `tel:+386${digits.slice(1)}`;
  return `tel:${digits}`;
}
