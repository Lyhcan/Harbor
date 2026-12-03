import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { useSubTabs } from "./sub-tabs";
import { Section } from "./shared";
import { SubtitleStylePanel } from "./player-panel";
import { SubtitleOffsetSettings } from "./player-panel/subtitle-offset-settings";
import { SubtitlesLanguageTab } from "./language-panel/subtitles-tab";
import { SubSourcesPanel } from "./sub-sources-panel";
import { AutoSyncPanel } from "./autosync-panel";
import { AiSubtitlesPanel } from "./ai-subtitles-panel";

type Tab = "languages" | "sources" | "sync" | "look" | "generation";

const SUBTITLES_TAB_STORAGE_KEY = "harbor.settings.subtitles.tab";
const SUBTITLES_TAB_EVENT = "harbor:settings-subtitles-tab";
const VALID_TABS = new Set<Tab>(["languages", "sources", "sync", "look", "generation"]);

function consumeInitialTab(): Tab {
  if (typeof sessionStorage === "undefined") return "languages";
  try {
    const requested = sessionStorage.getItem(SUBTITLES_TAB_STORAGE_KEY);
    if (requested) {
      sessionStorage.removeItem(SUBTITLES_TAB_STORAGE_KEY);
      if (VALID_TABS.has(requested as Tab)) return requested as Tab;
    }
  } catch {
    /* ignore storage errors */
  }
  return "languages";
}

export function SubtitlesPanel() {
  const t = useT();
  const [tab, setTab] = useState<Tab>(consumeInitialTab);
  useEffect(() => {
    const onSwitch = (e: Event) => {
      const requested = (e as CustomEvent<{ tab?: string }>).detail?.tab;
      if (requested && VALID_TABS.has(requested as Tab)) {
        try {
          sessionStorage.removeItem(SUBTITLES_TAB_STORAGE_KEY);
        } catch {}
        setTab(requested as Tab);
      }
    };
    window.addEventListener(SUBTITLES_TAB_EVENT, onSwitch);
    return () => window.removeEventListener(SUBTITLES_TAB_EVENT, onSwitch);
  }, []);
  const tabs = [
    { id: "languages" as const, label: t("Languages") },
    { id: "sources" as const, label: t("Sources") },
    { id: "sync" as const, label: t("Sync") },
    { id: "look" as const, label: t("Look") },
    { id: "generation" as const, label: t("Generation") },
  ];
  useSubTabs(tabs, tab, (id) => setTab(id as Tab));
  return (
    <div key={tab} className="harbor-cascade flex flex-col gap-10">
      {tab === "languages" && <SubtitlesLanguageTab />}
      {tab === "sources" && <SubSourcesPanel />}
      {tab === "sync" && <AutoSyncPanel />}
      {tab === "look" && <LookTab />}
      {tab === "generation" && <AiSubtitlesPanel />}
    </div>
  );
}

function LookTab() {
  const t = useT();
  return (
    <>
      <Section
        title={t("Subtitle style")}
        subtitle={t(
          "Adjust the text and background. The preview shows your changes as you make them.",
        )}
      >
        <SubtitleStylePanel />
      </Section>
      <Section
        title={t("Sync indicator")}
        subtitle={t(
          "The small on-screen readout that appears while you nudge subtitle timing with Z and X during playback. Automatic syncing lives in the Sync tab.",
        )}
      >
        <SubtitleOffsetSettings />
      </Section>
    </>
  );
}
