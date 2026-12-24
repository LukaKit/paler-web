import { PAGE_IDS, type PageId } from "@paler/shared";

interface PageInfo {
  label: string;
  description: string;
  /** Whether the website shows the longer text of this page. */
  body: boolean;
}

const INFO: Record<PageId, PageInfo> = {
  home: { label: "Domača stran", description: "Velik naslov in uvod", body: false },
  services: { label: "Storitve", description: "Seznam storitev, uvod in besedilo", body: true },
  about: { label: "O nas", description: "Predstavitev delavnice", body: true },
  contact: { label: "Kontakt", description: "Uvod in dodatno besedilo", body: true },
  privacy: { label: "Politika zasebnosti", description: "Pravno besedilo", body: true },
};

export const PAGES = PAGE_IDS.map((id) => ({ id, ...INFO[id] }));
