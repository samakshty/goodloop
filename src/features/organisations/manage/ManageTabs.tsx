"use client";

import { TabsNav, type TabItem } from "@/components/ui/tabs-nav";

/** Section links for the manage area. */
export function ManageTabs({ links }: { links: TabItem[] }) {
  return <TabsNav label="Manage organisation" items={links} />;
}
