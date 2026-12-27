"use client";
import { useChannelSessions } from "@/hooks/channels/useChannelSessions";
import { useAuth } from "@/hooks/auth/AuthProvider";
import { useConversationTagVocabulary } from "@/hooks/inbox/useConversationTags";
import { useConversationCounts } from "@/hooks/inbox/useConversationCounts";
import { InboxFiltersView, type InboxFiltersValue } from "./InboxFiltersView";
export { visibleInboxTabs } from "./InboxFiltersView";
export type { InboxTab, InboxFiltersValue } from "./InboxFiltersView";

export function InboxFilters({ value, onChange }: {
  value: InboxFiltersValue;
  onChange: (next: InboxFiltersValue) => void;
}) {
  const { data: channels } = useChannelSessions({ refetchInterval: 30_000 });
  const { activeOrg } = useAuth();
  const { data: tagVocabulary } = useConversationTagVocabulary(activeOrg?.orgId ?? null);
  const { data: counts } = useConversationCounts(activeOrg?.orgId ?? null);

  return <InboxFiltersView value={value} onChange={onChange} channels={channels}
    activeOrg={activeOrg} tagVocabulary={tagVocabulary} counts={counts} />;
}
