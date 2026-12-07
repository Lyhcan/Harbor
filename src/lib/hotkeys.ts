// Lookup bindings apply only while picking a word in the subtitles, so they
// can reuse keys the player already uses (the arrows, Enter, Escape).
export type HotkeyScope = "Player" | "Global" | "Manga" | "Word lookup";

export type HotkeyId =
  | "playerClose"
  | "playerPlayPause"
  | "playerSeekBack10"
  | "playerSeekForward10"
  | "playerSeekBackShort"
  | "playerSeekForwardShort"
  | "playerSeekBack30"
  | "playerSeekForward30"
  | "playerFrameBack"
  | "playerFrameForward"
  | "playerVolumeUp"
  | "playerVolumeDown"
  | "playerMute"
  | "playerFullscreen"
  | "playerPip"
  | "playerSubtitleCycle"
  | "playerSubtitleCycleAlt"
  | "playerSubtitleCycleBack"
  | "playerLoopStart"
  | "playerLoopEnd"
  | "playerLoopClear"
  | "playerAudioCycle"
  | "playerSubSizeDown"
  | "playerSubSizeUp"
  | "playerSubtitleToggle"
  | "playerSubNext"
  | "playerSubPrev"
  | "playerSubReplay"
  | "playerAnkiNewCard"
  | "playerAnkiUpdateLast"
  | "playerAnkiAudioCard"
  | "playerRecordNew"
  | "playerRecordUpdate"
  | "playerRecordAudio"
  | "playerLookupMode"
  | "playerSubtitleHistory"
  | "playerLanguageLearningMenu"
  | "playerPopupBigger"
  | "playerPopupSmaller"
  | "lookupNextWord"
  | "lookupPrevWord"
  | "lookupPrevLine"
  | "lookupNextLine"
  | "lookupOpenPopup"
  | "lookupAddAnki"
  | "lookupAiExplain"
  | "lookupWordAudio"
  | "lookupScrollDown"
  | "lookupScrollUp"
  | "lookupExit"
  | "playerNextEpisode"
  | "playerPrevEpisode"
  | "playerPrevChannel"
  | "playerStart"
  | "playerEnd"
  | "playerStats"
  | "playerAnime4kToggle"
  | "playerAnime4kOn"
  | "playerAnime4kOff"
  | "playerRtxHdrToggle"
  | "playerRtxVsrToggle"
  | "playerCrop"
  | "playerSkipSegment"
  | "playerUndoSkip"
  | "playerPanscanUp"
  | "playerPanscanDown"
  | "playerScreenshot"
  | "playerGifRecord"
  | "playerClipRecord"
  | "playerSpeedDown"
  | "playerSpeedUp"
  | "playerHalfSpeed"
  | "playerSubDelayDown"
  | "playerSubDelayUp"
  | "playerAiSubtitlesToggle"
  | "playerAiSubtitlesRegenerate"
  | "playerStreamSwitcher"
  | "playerEpisodePanel"
  | "playerTvGuide"
  | "playerDvr"
  | "playerSleep"
  | "playerShortcuts"
  | "playerScreenLock"
  | "playerReloadSource"
  | "playerRestartServer"
  | "globalUiScaleUp"
  | "globalUiScaleDown"
  | "globalUiScaleReset"
  | "globalSearchFocus"
  | "globalFocusNav"
  | "globalSettingsOpen"
  | "globalSearchOverlay"
  | "globalRoomNext"
  | "globalRoomPrev"
  | "globalRoomDigits"
  | "globalWindowFullscreen"
  | "globalMemoryMonitor"
  | "globalTestError"
  | "playerFocusControls"
  | "playerChatCompose"
  | "playerJumpDigits"
  | "mangaFullscreen"
  | "mangaMatch";

export type HotkeyDef = {
  id: HotkeyId;
  scope: HotkeyScope;
  label: string;
  description: string;
  defaultBinding: string;
  group?: string;
  // Settings section it is listed under, when not its scope's own.
  shownIn?: HotkeyScope;
};

export const HOTKEYS: HotkeyDef[] = [
  {
    id: "globalSearchFocus",
    scope: "Global",
    group: "Navigation",
    label: "Focus search",
    description: "Jump to the top-bar search from anywhere.",
    defaultBinding: "/",
  },
  {
    id: "globalFocusNav",
    scope: "Global",
    group: "Navigation",
    label: "Focus navigation menu",
    description: "Move focus to the main navigation bar from anywhere outside the player.",
    defaultBinding: "",
  },
  {
    id: "globalSettingsOpen",
    scope: "Global",
    group: "Navigation",
    label: "Open settings",
    description: "Open Harbor's settings outside playback.",
    defaultBinding: "ctrl+s",
  },
  {
    id: "globalSearchOverlay",
    scope: "Global",
    group: "Navigation",
    label: "Open search",
    description: "Open or close the search overlay.",
    defaultBinding: "ctrl+k",
  },
  {
    id: "globalRoomNext",
    scope: "Global",
    group: "Navigation",
    label: "Next room",
    description: "Go to the next room in the sidebar. Off while the player is open.",
    defaultBinding: "ctrl+Tab",
  },
  {
    id: "globalRoomPrev",
    scope: "Global",
    group: "Navigation",
    label: "Previous room",
    description: "Go to the previous room in the sidebar. Off while the player is open.",
    defaultBinding: "ctrl+shift+Tab",
  },
  {
    id: "globalRoomDigits",
    scope: "Global",
    group: "Navigation",
    label: "Go to room 1-9",
    description:
      "Hold this modifier and press 1-9 to open that sidebar room. When changing it, press any digit with the modifier you want, or Delete to turn it off. Off while the player is open.",
    defaultBinding: "ctrl",
  },
  {
    id: "globalWindowFullscreen",
    scope: "Global",
    group: "Interface",
    label: "Toggle window fullscreen",
    description: "Make Harbor's window fill the screen, or restore it.",
    defaultBinding: "F11",
  },
  {
    id: "globalMemoryMonitor",
    scope: "Global",
    group: "Developer",
    label: "Toggle memory monitor",
    description: "Show or hide the memory and cache monitor.",
    defaultBinding: "ctrl+shift+m",
  },
  {
    id: "globalTestError",
    scope: "Global",
    group: "Developer",
    label: "Show test error page",
    description: "Open Harbor's error page with a sample error, to check how it looks.",
    defaultBinding: "ctrl+shift+e",
  },
  {
    id: "globalUiScaleUp",
    scope: "Global",
    group: "Interface",
    label: "Increase interface scale",
    description: "Make Harbor's interface larger.",
    defaultBinding: "ctrl+=",
  },
  {
    id: "globalUiScaleDown",
    scope: "Global",
    group: "Interface",
    label: "Decrease interface scale",
    description: "Make Harbor's interface smaller.",
    defaultBinding: "ctrl+-",
  },
  {
    id: "globalUiScaleReset",
    scope: "Global",
    group: "Interface",
    label: "Reset interface scale",
    description: "Restore Harbor's interface scale to 100%.",
    defaultBinding: "ctrl+0",
  },

  {
    id: "playerClose",
    scope: "Player",
    group: "Playback",
    label: "Close player",
    description: "Exit playback and return to the previous view.",
    defaultBinding: "Escape",
  },
  {
    id: "playerPlayPause",
    scope: "Player",
    group: "Playback",
    label: "Play / pause",
    description: "Toggle playback.",
    defaultBinding: "Space",
  },
  {
    id: "playerFullscreen",
    scope: "Player",
    group: "Playback",
    label: "Toggle fullscreen",
    description: "Enter or exit fullscreen.",
    defaultBinding: "f",
  },
  {
    id: "playerPip",
    scope: "Player",
    group: "Playback",
    label: "Picture-in-picture",
    description: "Pop the video into a small always-on-top window, or restore it.",
    defaultBinding: "u",
  },
  {
    id: "playerScreenLock",
    scope: "Player",
    group: "Playback",
    label: "Lock player controls",
    description: "Block mouse and keyboard input until you unlock the player.",
    defaultBinding: "ctrl+l",
  },
  {
    id: "playerStats",
    scope: "Player",
    group: "Playback",
    label: "Toggle stats overlay",
    description: "Show or hide the playback stats overlay.",
    defaultBinding: "i",
  },
  {
    id: "playerSkipSegment",
    scope: "Player",
    group: "Playback",
    label: "Skip intro / credits",
    description: "Skip the intro, recap, credits or ad that is playing now.",
    defaultBinding: "k",
  },
  {
    id: "playerUndoSkip",
    scope: "Player",
    group: "Playback",
    label: "Undo skip",
    description: "Jump back to where you were before the last skip, while Undo skip is showing.",
    defaultBinding: "alt+k",
  },
  {
    id: "playerCrop",
    scope: "Player",
    group: "Playback",
    label: "Cycle aspect / crop",
    description: "Cycle aspect and crop modes: Fit, Fill, Zoom, 16:9, 4:3, Original.",
    defaultBinding: "v",
  },
  {
    id: "playerPanscanDown",
    scope: "Player",
    group: "Playback",
    label: "Zoom out",
    description: "Step zoom out to restore baked-in black bars (Zoom mode).",
    defaultBinding: "-",
  },
  {
    id: "playerPanscanUp",
    scope: "Player",
    group: "Playback",
    label: "Zoom in",
    description: "Step zoom in to crop baked-in black bars (Zoom mode).",
    defaultBinding: "=",
  },
  {
    id: "playerScreenshot",
    scope: "Player",
    group: "Playback",
    label: "Screenshot",
    description: "Save the current frame (video only, no subtitles) as a PNG to Pictures/Harbor.",
    defaultBinding: "p",
  },
  {
    id: "playerGifRecord",
    scope: "Player",
    group: "Playback",
    label: "Record GIF",
    description:
      "Start or stop recording a GIF of the video (no subtitles). Saves to Pictures/Harbor.",
    defaultBinding: "o",
  },
  {
    id: "playerClipRecord",
    scope: "Player",
    group: "Playback",
    label: "Save video clip",
    description:
      "Save the last seconds of video, set by Clip length, as a clip with audio, choosing subtitles on or off. Saves to Pictures/Harbor.",
    defaultBinding: "c",
  },
  {
    id: "playerAnime4kToggle",
    scope: "Player",
    group: "Playback",
    label: "Toggle Anime4K",
    description: "Turn Anime4K upscaling on (auto) or off. Only active when shaders are available.",
    defaultBinding: "a",
  },
  {
    id: "playerAnime4kOn",
    scope: "Player",
    group: "Playback",
    label: "Anime4K on",
    description: "Turn Anime4K upscaling on. Only active when shaders are available.",
    defaultBinding: "ctrl+1",
  },
  {
    id: "playerAnime4kOff",
    scope: "Player",
    group: "Playback",
    label: "Anime4K off",
    description: "Turn Anime4K upscaling off.",
    defaultBinding: "ctrl+0",
  },
  {
    id: "playerRtxHdrToggle",
    scope: "Player",
    group: "Playback",
    label: "Toggle RTX Video HDR",
    description:
      "Toggle RTX Video HDR during mpv playback. Unavailable while HDR-to-SDR tonemapping or SVP is active.",
    defaultBinding: "ctrl+h",
  },
  {
    id: "playerRtxVsrToggle",
    scope: "Player",
    group: "Playback",
    label: "Toggle RTX Super Resolution",
    description:
      "Toggle RTX Video Super Resolution during mpv playback. Unavailable while SVP is active.",
    defaultBinding: "ctrl+u",
  },

  {
    id: "playerSeekBack10",
    scope: "Player",
    group: "Seeking",
    label: "Seek back",
    description: "Jump back by the Back seek step set under Behavior.",
    defaultBinding: "ArrowLeft",
  },
  {
    id: "playerSeekForward10",
    scope: "Player",
    group: "Seeking",
    label: "Seek forward",
    description: "Jump forward by the Forward seek step set under Behavior.",
    defaultBinding: "ArrowRight",
  },
  {
    id: "playerSeekBackShort",
    scope: "Player",
    group: "Seeking",
    label: "Short seek back",
    description: "Jump back by the shorter Short seek step set under Behavior.",
    defaultBinding: "shift+ArrowLeft",
  },
  {
    id: "playerSeekForwardShort",
    scope: "Player",
    group: "Seeking",
    label: "Short seek forward",
    description: "Jump forward by the shorter Short seek step set under Behavior.",
    defaultBinding: "shift+ArrowRight",
  },
  {
    id: "playerSeekBack30",
    scope: "Player",
    group: "Seeking",
    label: "Long seek back",
    description: "Jump back by the Long seek step set under Behavior (30 seconds by default).",
    defaultBinding: ",",
  },
  {
    id: "playerSeekForward30",
    scope: "Player",
    group: "Seeking",
    label: "Long seek forward",
    description: "Jump forward by the Long seek step set under Behavior (30 seconds by default).",
    defaultBinding: ".",
  },
  {
    id: "playerFrameBack",
    scope: "Player",
    group: "Seeking",
    label: "Previous frame",
    description: "Step back one frame and pause. Frame-accurate on mpv.",
    defaultBinding: "shift+<",
  },
  {
    id: "playerFrameForward",
    scope: "Player",
    group: "Seeking",
    label: "Next frame",
    description: "Step forward one frame and pause. Frame-accurate on mpv.",
    defaultBinding: "shift+>",
  },
  {
    id: "playerStart",
    scope: "Player",
    group: "Seeking",
    label: "Jump to start",
    description: "Seek to the beginning.",
    defaultBinding: "Home",
  },
  {
    id: "playerEnd",
    scope: "Player",
    group: "Seeking",
    label: "Jump to end",
    description: "Seek to the last half second.",
    defaultBinding: "End",
  },
  {
    id: "playerJumpDigits",
    scope: "Player",
    group: "Seeking",
    label: "Jump through video 0-9",
    description:
      "Press 0-9 to jump to that tenth of the video (0 is the start, 5 the middle). When changing it, press any digit with the modifier you want, or Delete to turn it off.",
    defaultBinding: "none",
  },
  {
    id: "playerLoopStart",
    scope: "Player",
    group: "Seeking",
    label: "Set loop start (A)",
    description: "Mark where the A-B loop starts.",
    defaultBinding: "shift+i",
  },
  {
    id: "playerLoopEnd",
    scope: "Player",
    group: "Seeking",
    label: "Set loop end (B)",
    description: "Mark where the A-B loop ends; playback then repeats between the two marks.",
    defaultBinding: "shift+o",
  },
  {
    id: "playerLoopClear",
    scope: "Player",
    group: "Seeking",
    label: "Clear A-B loop",
    description: "Clear the A-B loop and play on normally.",
    defaultBinding: "shift+l",
  },

  {
    id: "playerVolumeUp",
    scope: "Player",
    group: "Volume",
    label: "Volume up",
    description: "Raise volume (hold Shift for big steps).",
    defaultBinding: "ArrowUp",
  },
  {
    id: "playerVolumeDown",
    scope: "Player",
    group: "Volume",
    label: "Volume down",
    description: "Lower volume (hold Shift for big steps).",
    defaultBinding: "ArrowDown",
  },
  {
    id: "playerMute",
    scope: "Player",
    group: "Volume",
    label: "Toggle mute",
    description: "Mute or unmute audio.",
    defaultBinding: "m",
  },

  {
    id: "playerSubtitleCycle",
    scope: "Player",
    group: "Tracks",
    label: "Cycle subtitles",
    description: "Cycle through available subtitle tracks.",
    defaultBinding: "s",
  },
  {
    id: "playerSubtitleCycleAlt",
    scope: "Player",
    group: "Tracks",
    label: "Cycle subtitles (alt)",
    description: "A second binding for the same action so muscle memory survives.",
    defaultBinding: "c",
  },
  {
    id: "playerSubtitleCycleBack",
    scope: "Player",
    group: "Tracks",
    label: "Cycle subtitles backward",
    description: "Cycle through subtitle tracks in reverse order.",
    defaultBinding: "shift+s",
  },
  {
    id: "playerAudioCycle",
    scope: "Player",
    group: "Tracks",
    label: "Cycle audio tracks",
    description: "Switch to the next available audio track.",
    defaultBinding: "d",
  },
  {
    id: "playerSubSizeDown",
    scope: "Player",
    group: "Tracks",
    label: "Smaller subtitles",
    description: "Decrease the subtitle text size.",
    defaultBinding: "shift+{",
  },
  {
    id: "playerSubSizeUp",
    scope: "Player",
    group: "Tracks",
    label: "Larger subtitles",
    description: "Increase the subtitle text size.",
    defaultBinding: "shift+}",
  },
  {
    id: "playerSubtitleToggle",
    scope: "Player",
    group: "Tracks",
    label: "Toggle subtitles on/off",
    description:
      "Hide every subtitle (primary and secondary), or show the primary again. Hidden subtitles still work for line seeking, replay and Anki cards.",
    defaultBinding: "",
  },
  {
    id: "playerSubNext",
    scope: "Player",
    group: "Tracks",
    label: "Next subtitle line",
    description: "Jump to the start of the next subtitle line.",
    defaultBinding: "",
  },
  {
    id: "playerSubPrev",
    scope: "Player",
    group: "Tracks",
    label: "Previous subtitle line",
    description: "Jump to the start of the previous subtitle line.",
    defaultBinding: "",
  },
  {
    id: "playerSubReplay",
    scope: "Player",
    group: "Tracks",
    label: "Replay current subtitle",
    description:
      "Go back to the start of the line on screen and play it again, or of the last line shown when there is none.",
    defaultBinding: "",
  },
  {
    id: "playerSubDelayDown",
    scope: "Player",
    group: "Tracks",
    label: "Subtitle delay −0.1s",
    description: "Shift subtitle timing earlier (Shift for fine steps).",
    defaultBinding: "z",
  },
  {
    id: "playerSubDelayUp",
    scope: "Player",
    group: "Tracks",
    label: "Subtitle delay +0.1s",
    description: "Shift subtitle timing later (Shift for fine steps).",
    defaultBinding: "x",
  },
  {
    id: "playerAiSubtitlesToggle",
    scope: "Player",
    group: "Tracks",
    label: "Generate / toggle AI subtitles",
    description:
      "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.",
    defaultBinding: "ctrl+g",
  },
  {
    id: "playerAiSubtitlesRegenerate",
    scope: "Player",
    group: "Tracks",
    label: "Regenerate AI subtitles",
    description:
      "Generate AI subtitles from scratch for the current video, ignoring cached results.",
    defaultBinding: "ctrl+alt+g",
  },

  {
    id: "playerNextEpisode",
    scope: "Player",
    group: "Navigation",
    label: "Next episode",
    description: "Skip to the next episode if available.",
    defaultBinding: "n",
  },
  {
    id: "playerPrevEpisode",
    scope: "Player",
    group: "Navigation",
    label: "Previous episode",
    description: "Skip to the previous episode if available.",
    defaultBinding: "b",
  },
  {
    id: "playerPrevChannel",
    scope: "Player",
    group: "Navigation",
    label: "Previous channel",
    description: "Jump back to the last live channel you watched (live TV only).",
    defaultBinding: "h",
  },
  {
    id: "playerFocusControls",
    scope: "Player",
    group: "Navigation",
    label: "Focus player controls",
    description:
      "Focus the player control bar to navigate its buttons with the D-pad or arrow keys. Press again or press Back to return to playback shortcuts.",
    defaultBinding: "",
  },
  {
    id: "playerChatCompose",
    scope: "Player",
    group: "Navigation",
    label: "Write a chat message",
    description: "Open the watch-party chat box (in a Together room).",
    defaultBinding: "t",
  },

  {
    id: "playerSpeedDown",
    scope: "Player",
    group: "Speed",
    label: "Speed down",
    description: "Slow playback by the Speed step set under Behavior (0.25x by default).",
    defaultBinding: "[",
  },
  {
    id: "playerSpeedUp",
    scope: "Player",
    group: "Speed",
    label: "Speed up",
    description: "Speed playback up by the Speed step set under Behavior (0.25x by default).",
    defaultBinding: "]",
  },
  {
    id: "playerHalfSpeed",
    scope: "Player",
    group: "Speed",
    label: "Toggle slow speed",
    description:
      "Switch between normal speed and the slow speed set under Behavior (0.5x by default).",
    defaultBinding: "",
  },

  {
    id: "playerAnkiNewCard",
    scope: "Player",
    group: "Immersion",
    label: "Anki: card from the subtitle",
    description:
      "Add a card from the line on screen with its sentence, audio and picture, using the deck and fields under Dictionary & Anki. With a word selected in the subtitles, the word and its definitions go on the card too. mpv only.",
    defaultBinding: "",
  },
  {
    id: "playerAnkiUpdateLast",
    scope: "Player",
    group: "Immersion",
    label: "Anki: update last card",
    description:
      "Put the line on screen (sentence, audio, picture) into the newest card of the deck, if it was added in the last few minutes. With a word selected, the word and its definitions too. mpv only.",
    defaultBinding: "",
  },
  {
    id: "playerAnkiAudioCard",
    scope: "Player",
    group: "Immersion",
    label: "Anki: audio card",
    description:
      "Add an audio-only card from the line on screen, using the audio card deck. mpv only.",
    defaultBinding: "",
  },
  {
    id: "playerRecordNew",
    scope: "Player",
    group: "Immersion",
    label: "Record → new card",
    description:
      "Press once to start recording, again to stop and add a card with that stretch. Works without subtitles. With a word selected when you stop, the word and its definitions go on the card too. mpv only.",
    defaultBinding: "",
  },
  {
    id: "playerRecordUpdate",
    scope: "Player",
    group: "Immersion",
    label: "Record → update last card",
    description:
      "Press once to start recording, again to stop and put that stretch into the newest card. Works without subtitles. With a word selected when you stop, the word and its definitions too. mpv only.",
    defaultBinding: "",
  },
  {
    id: "playerRecordAudio",
    scope: "Player",
    group: "Immersion",
    label: "Record → audio card",
    description:
      "Press once to start recording, again to stop and add an audio card with that stretch. Works without subtitles. mpv only.",
    defaultBinding: "",
  },
  {
    id: "playerLookupMode",
    // Works in the player (it is what enters the mode), but is listed with
    // the keys it leads to.
    scope: "Player",
    shownIn: "Word lookup",
    group: "Enter and leave",
    label: "Pick a word in the subtitles",
    description:
      "Pause and select the first word of the subtitle to look it up without the mouse. Move between words with the Word lookup keys; press again to leave.",
    defaultBinding: "",
  },
  {
    id: "playerPopupBigger",
    scope: "Player",
    group: "Immersion",
    label: "Bigger dictionary popup",
    description: "Make the subtitle dictionary popup 10% bigger. Saved as the Popup size setting.",
    defaultBinding: "",
  },
  {
    id: "playerPopupSmaller",
    scope: "Player",
    group: "Immersion",
    label: "Smaller dictionary popup",
    description: "Make the subtitle dictionary popup 10% smaller. Saved as the Popup size setting.",
    defaultBinding: "",
  },
  {
    id: "playerSubtitleHistory",
    scope: "Player",
    group: "Immersion",
    label: "Toggle subtitle history",
    description:
      "Show or hide the subtitle history overlay. During Word lookup, moves focus directly into the history.",
    defaultBinding: "",
  },
  {
    id: "playerLanguageLearningMenu",
    scope: "Player",
    group: "Immersion",
    label: "Open Language Learning menu",
    description: "Open or close the quick Language Learning menu in the player.",
    defaultBinding: "",
  },

  {
    id: "lookupNextWord",
    scope: "Word lookup",
    group: "Words",
    label: "Next word",
    description: "Select and look up the next word.",
    defaultBinding: "ArrowRight",
  },
  {
    id: "lookupPrevWord",
    scope: "Word lookup",
    group: "Words",
    label: "Previous word",
    description: "Select and look up the previous word.",
    defaultBinding: "ArrowLeft",
  },
  {
    id: "lookupPrevLine",
    scope: "Word lookup",
    group: "Words",
    label: "Line above",
    description: "Go to the first word of the subtitle line above.",
    defaultBinding: "ArrowUp",
  },
  {
    id: "lookupNextLine",
    scope: "Word lookup",
    group: "Words",
    label: "Line below",
    description: "Go to the first word of the subtitle line below.",
    defaultBinding: "ArrowDown",
  },
  {
    id: "lookupOpenPopup",
    scope: "Word lookup",
    group: "Popup",
    label: "Show the popup",
    description:
      "Open or close the dictionary popup for the selected word. Moving to another word closes it.",
    defaultBinding: "Enter",
  },
  {
    id: "lookupAddAnki",
    scope: "Word lookup",
    group: "Popup",
    label: "Add to Anki",
    description: "Add the selected word to Anki, like the Anki button in the popup.",
    defaultBinding: "a",
  },
  {
    id: "lookupAiExplain",
    scope: "Word lookup",
    group: "Popup",
    label: "Generate AI explanation",
    description: "Generate the AI explanation of the word, or generate it again.",
    defaultBinding: "g",
  },
  {
    id: "lookupWordAudio",
    scope: "Word lookup",
    group: "Popup",
    label: "Play word audio",
    description: "Play the word's local audio; press again for the next voice.",
    defaultBinding: "p",
  },
  {
    id: "lookupScrollDown",
    scope: "Word lookup",
    group: "Popup",
    label: "Scroll popup down",
    description: "Scroll the definitions down. On a controller the right stick scrolls too.",
    defaultBinding: "shift+ArrowDown",
  },
  {
    id: "lookupScrollUp",
    scope: "Word lookup",
    group: "Popup",
    label: "Scroll popup up",
    description: "Scroll the definitions up.",
    defaultBinding: "shift+ArrowUp",
  },
  {
    id: "lookupExit",
    scope: "Word lookup",
    group: "Popup",
    label: "Leave word lookup",
    description:
      "Close the popup and resume playback if picking a word paused it. Also closes a popup opened with the mouse or the controller pointer.",
    defaultBinding: "Escape",
  },

  {
    id: "playerStreamSwitcher",
    scope: "Player",
    group: "Panels",
    label: "Stream switcher",
    description: "Open or close the in-player stream switcher.",
    defaultBinding: "w",
  },
  {
    id: "playerEpisodePanel",
    scope: "Player",
    group: "Panels",
    label: "Up next / episodes",
    description: "Open or close the episode panel.",
    defaultBinding: "e",
  },
  {
    id: "playerTvGuide",
    scope: "Player",
    group: "Panels",
    label: "TV guide",
    description: "Open or close the live TV guide (live channels only).",
    defaultBinding: "g",
  },
  {
    id: "playerDvr",
    scope: "Player",
    group: "Panels",
    label: "DVR / record",
    description: "Open or close the live TV recorder (live channels only).",
    defaultBinding: "r",
  },
  {
    id: "playerShortcuts",
    scope: "Player",
    group: "Panels",
    label: "Show keyboard shortcuts",
    description: "Show or hide the list of player shortcuts.",
    defaultBinding: "shift+?",
  },
  {
    id: "playerSleep",
    scope: "Player",
    group: "Panels",
    label: "Sleep at end of episode",
    description: "Toggle a sleep timer that pauses when this episode ends.",
    defaultBinding: "l",
  },

  {
    id: "playerReloadSource",
    scope: "Player",
    group: "Recovery",
    label: "Reload source",
    description: "Re-open the stream you are watching and pick it back up where you left off.",
    defaultBinding: "ctrl+alt+r",
  },
  {
    id: "playerRestartServer",
    scope: "Player",
    group: "Recovery",
    label: "Restart streaming server",
    description:
      "Restart Harbor's own streaming server, then reload the stream once it is back. Desktop only.",
    defaultBinding: "ctrl+alt+s",
  },

  {
    id: "mangaFullscreen",
    scope: "Manga",
    group: "Reader",
    label: "Toggle fullscreen",
    description: "Enter or exit fullscreen while reading.",
    defaultBinding: "f",
  },
  {
    id: "mangaMatch",
    scope: "Manga",
    group: "Reader",
    label: "Manga match",
    description: "Open the match picker to map the current manga to AniList or MyAnimeList.",
    defaultBinding: "c",
  },
];

export const HOTKEY_MAP: Record<HotkeyId, HotkeyDef> = Object.fromEntries(
  HOTKEYS.map((h) => [h.id, h]),
) as Record<HotkeyId, HotkeyDef>;

function bindingForKey(
  key: string,
  modifiers: { ctrl: boolean; shift: boolean; alt: boolean; meta: boolean },
): string {
  const mods: string[] = [];
  // Letters are stored lowercase, so Caps Lock never changes a binding and Shift+K is its own key.
  const isLetter = key.length === 1 && /[a-zA-Z]/.test(key);
  if (modifiers.ctrl) mods.push("ctrl");
  if (modifiers.shift) mods.push("shift");
  if (modifiers.alt) mods.push("alt");
  if (modifiers.meta) mods.push("meta");
  if (key === " ") key = "Space";
  if (isLetter) key = key.toLowerCase();
  return mods.length === 0 ? key : mods.join("+") + "+" + key;
}

export function eventToBinding(e: KeyboardEvent): string {
  return bindingForKey(e.key, {
    ctrl: e.ctrlKey,
    shift: e.shiftKey,
    alt: e.altKey,
    meta: e.metaKey,
  });
}

/** The binding a press would have without Shift, for actions that use Shift as a step-size modifier. */
export function eventToUnshiftedBinding(e: KeyboardEvent): string {
  return bindingForKey(e.key, { ctrl: e.ctrlKey, shift: false, alt: e.altKey, meta: e.metaKey });
}

export function isModifierOnly(e: KeyboardEvent): boolean {
  return e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta";
}

export function isTypingTarget(e: KeyboardEvent): boolean {
  const node = (e.target ??
    (typeof document === "undefined" ? null : document.activeElement)) as HTMLElement | null;
  if (!node || node.nodeType !== 1) return false;
  const tag = node.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (node.isContentEditable) return true;
  const role = node.getAttribute("role");
  return role === "textbox" || role === "searchbox" || role === "combobox";
}

// While the settings panel records a new binding, every key belongs to it:
// navigation and other hotkeys must not act on the key being recorded.
let bindingCapture = false;

export function setBindingCapture(on: boolean): void {
  bindingCapture = on;
}

export function isBindingCapture(): boolean {
  return bindingCapture;
}

export function shouldHandleGlobalKeyboardEvent(e: KeyboardEvent): boolean {
  if (bindingCapture) return false;
  if (typeof document !== "undefined" && !document.hasFocus()) return false;
  return !e.isComposing && e.key !== "Process" && !isTypingTarget(e);
}

function bindingOverride(id: HotkeyId, overrides: Record<string, string>): string | undefined {
  const override = overrides[id];
  // An empty override is a shortcut the user cleared: no key at all.
  return typeof override === "string" ? override : undefined;
}

// Digit groups store only their modifier ("none", "ctrl", "ctrl+shift" or "off"); the digit comes from the key press.
const DIGIT_GROUPS = new Set<HotkeyId>(["playerJumpDigits", "globalRoomDigits"]);
export const DIGIT_GROUP_OFF = "off";
const NO_MODIFIER = "none";

export function digitGroup(id: HotkeyId): boolean {
  return DIGIT_GROUPS.has(id);
}

/** The modifier a capture key press picks for a digit group, or null while only a modifier is held. */
export function digitModifier(e: KeyboardEvent): string | null {
  if (/^[0-9]$/.test(e.key) || /^Digit[0-9]$/.test(e.code ?? "")) {
    const binding = bindingForKey("0", {
      ctrl: e.ctrlKey,
      shift: e.shiftKey,
      alt: e.altKey,
      meta: e.metaKey,
    });
    return binding === "0" ? NO_MODIFIER : binding.slice(0, -2);
  }
  if (e.key === "Delete" || e.key === "Backspace") return DIGIT_GROUP_OFF;
  return null;
}

/** The digit 0-9 a press triggers for a digit group bound to `modifier`, or null. */
export function digitFromEvent(e: KeyboardEvent, modifier: string): number | null {
  if (!modifier || modifier === DIGIT_GROUP_OFF) return null;
  const match = /^Digit([0-9])$/.exec(e.code ?? "") ?? /^([0-9])$/.exec(e.key);
  if (!match) return null;
  const binding = bindingForKey(match[1], {
    ctrl: e.ctrlKey,
    shift: e.shiftKey,
    alt: e.altKey,
    meta: e.metaKey,
  });
  const wanted = modifier === NO_MODIFIER ? match[1] : `${modifier}+${match[1]}`;
  return binding === wanted ? Number(match[1]) : null;
}

function expand(id: HotkeyId, binding: string): string[] {
  if (!binding || binding === DIGIT_GROUP_OFF) return [];
  if (!digitGroup(id)) return [binding];
  const digits = id === "globalRoomDigits" ? "123456789" : "0123456789";
  return [...digits].map((d) => (binding === NO_MODIFIER ? d : `${binding}+${d}`));
}

/** Whether two bindings share a key press, counting each digit a digit group covers. */
export function bindingsOverlap(
  a: HotkeyId,
  aBinding: string,
  b: HotkeyId,
  bBinding: string,
): boolean {
  const left = expand(a, aBinding);
  return expand(b, bBinding).some((key) => left.includes(key));
}

/** Overrides for windows that run without SettingsProvider (PiP, video PiP), read from the settings mirror on each press. */
export function storedHotkeyOverrides(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem("harbor.settings") ?? "{}") as {
      hotkeys?: unknown;
    };
    const hotkeys = parsed.hotkeys;
    return hotkeys && typeof hotkeys === "object" ? (hotkeys as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** The player hotkey a press matches, for players outside the main view that reuse its keys. */
export function matchPlayerKey(
  e: KeyboardEvent,
  overrides: Record<string, string>,
  ids: readonly HotkeyId[],
): HotkeyId | null {
  const binding = eventToBinding(e);
  return ids.find((id) => effectiveBinding(id, overrides) === binding) ?? null;
}

/** Global keys stay live inside the player, so the two scopes share one key space. */
export function sharesKeys(a: HotkeyScope, b: HotkeyScope): boolean {
  return a === b || (a === "Player" && b === "Global") || (a === "Global" && b === "Player");
}

/** Actions that accept Shift+<their binding> as a fine/big step modifier when Shift+<key> is not explicitly bound elsewhere. */
export const SHIFT_STEP_HOTKEYS: ReadonlySet<HotkeyId> = new Set([
  "playerVolumeUp",
  "playerVolumeDown",
  "playerSubDelayDown",
  "playerSubDelayUp",
]);

export function hasExactBindingInScope(
  binding: string,
  overrides: Record<string, string>,
  scope: HotkeyScope,
): boolean {
  if (!binding) return false;
  return HOTKEYS.some(
    (h) => sharesKeys(h.scope, scope) && effectiveBinding(h.id, overrides) === binding,
  );
}

export function findShiftStepConflict(
  target: HotkeyId,
  binding: string,
  overrides: Record<string, string>,
): HotkeyId | null {
  if (!binding || digitGroup(target)) return null;
  const targetScope = HOTKEY_MAP[target].scope;
  if (binding.startsWith("shift+")) {
    const base = binding.slice("shift+".length);
    for (const stepId of SHIFT_STEP_HOTKEYS) {
      if (
        stepId !== target &&
        sharesKeys(HOTKEY_MAP[stepId].scope, targetScope) &&
        effectiveBinding(stepId, overrides) === base
      ) {
        return stepId;
      }
    }
  } else if (SHIFT_STEP_HOTKEYS.has(target)) {
    const shifted = `shift+${binding}`;
    const hit = HOTKEYS.find(
      (h) =>
        h.id !== target &&
        sharesKeys(h.scope, targetScope) &&
        effectiveBinding(h.id, overrides) === shifted,
    );
    if (hit) return hit.id;
  }
  return null;
}

export function effectiveBinding(id: HotkeyId, overrides: Record<string, string>): string {
  const own = bindingOverride(id, overrides);
  if (own !== undefined) return own;
  const def = HOTKEY_MAP[id];
  // Digit groups run last in the player, so one digit taken by another action never disables the rest.
  if (digitGroup(id)) return def.defaultBinding;
  // A key the user picked for another action wins over a default, so a new default never steals it.
  const claimed = Object.entries(overrides).some(
    ([other, binding]) =>
      other !== id &&
      other in HOTKEY_MAP &&
      sharesKeys(HOTKEY_MAP[other as HotkeyId].scope, def.scope) &&
      bindingsOverlap(id, def.defaultBinding, other as HotkeyId, binding),
  );
  return claimed ? "" : def.defaultBinding;
}

export function formatHotkeyBinding(id: HotkeyId, binding: string): string {
  if (!digitGroup(id)) return formatBindingForDisplay(binding);
  if (!binding || binding === DIGIT_GROUP_OFF) return formatBindingForDisplay("");
  const range = id === "globalRoomDigits" ? "1-9" : "0-9";
  return binding === NO_MODIFIER ? range : `${formatBindingForDisplay(binding)} + ${range}`;
}

export function formatBindingForDisplay(binding: string): string {
  // A shortcut with no key (such as a new action left unbound by default).
  if (!binding) return "—";
  return binding
    .split("+")
    .map((p) => {
      if (p === "ctrl") return "Ctrl";
      if (p === "shift") return "Shift";
      if (p === "alt") return "Alt";
      if (p === "meta") return "⌘";
      if (p === " ") return "Space";
      if (p === "ArrowUp") return "↑";
      if (p === "ArrowDown") return "↓";
      if (p === "ArrowLeft") return "←";
      if (p === "ArrowRight") return "→";
      if (p.length === 1) return p.toUpperCase();
      return p;
    })
    .join(" + ");
}

export function isPlayerHotkeyTarget(e: KeyboardEvent): boolean {
  const player = document.querySelector("[data-harbor-player]");
  if (!player || player.getAttribute("data-detached") === "true") return false;
  if (player.getAttribute("data-docked") !== "true") return true;
  const path = e.composedPath();
  return (
    path.includes(player) ||
    path.some(
      (node) =>
        node != null &&
        typeof (node as Element).matches === "function" &&
        (node as Element).matches(".hb-lookup-popup, [data-hb-word-audio-menu]"),
    )
  );
}

function isActiveLocalHotkeyScope(e: KeyboardEvent, scope: HotkeyScope): boolean {
  if (typeof document === "undefined") return false;
  if (scope === "Player") return isPlayerHotkeyTarget(e);
  return scope === "Manga" && document.querySelector("[data-harbor-manga-reader]") !== null;
}

const US_PUNCTUATION_BY_CODE: Record<string, readonly [string, string]> = {
  Backquote: ["`", "~"],
  Minus: ["-", "_"],
  Equal: ["=", "+"],
  BracketLeft: ["[", "{"],
  BracketRight: ["]", "}"],
  Backslash: ["\\", "|"],
  IntlBackslash: ["\\", "|"],
  Semicolon: [";", ":"],
  Quote: ["'", '"'],
  Comma: [",", "<"],
  Period: [".", ">"],
  Slash: ["/", "?"],
};

function defaultBindingFallbacks(e: KeyboardEvent): string[] {
  if (e.isComposing) return [];

  const altGraph = e.getModifierState?.("AltGraph") === true;
  const modifiers = {
    ctrl: altGraph ? false : e.ctrlKey,
    alt: altGraph ? false : e.altKey,
    meta: e.metaKey,
  };
  const fallbacks = new Set<string>();
  const add = (key: string, shift: boolean) => {
    fallbacks.add(bindingForKey(key, { ...modifiers, shift }));
  };

  // A layout can require Shift or AltGr for a character. Try both Shift states
  // so punctuation defaults such as "shift+<" still match where "<" is
  // unshifted, and digits match where the number row needs Shift.
  if (e.key.length === 1 && /^[\p{P}\p{S}\p{N}]$/u.test(e.key)) {
    add(e.key, false);
    add(e.key, true);
  }

  // Map non-ASCII digits back to their physical number-row digit.
  const digit = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
  if (digit && /^\p{Nd}$/u.test(e.key)) {
    add(digit[1], false);
    add(digit[1], true);
  }

  // A non-ASCII key still sits on a physical key. Fall back to what that key
  // would produce on a US layout. AltGr characters are handled above and must
  // not be interpreted as their physical position.
  if (!altGraph && e.key.length === 1 && e.key.charCodeAt(0) > 0x7f) {
    const letter = /^Key([A-Z])$/.exec(e.code);
    if (letter && /^\p{L}$/u.test(e.key)) {
      add(letter[1], e.shiftKey);
    } else {
      const us = US_PUNCTUATION_BY_CODE[e.code];
      if (us) add(e.shiftKey ? us[1] : us[0], e.shiftKey);
    }
  }

  return [...fallbacks];
}

export function createHotkeyMatcher(
  e: KeyboardEvent,
  overrides: Record<string, string>,
  scope: HotkeyScope,
  only?: HotkeyId,
): (id: HotkeyId) => boolean {
  const binding = eventToBinding(e);
  const isEligible = (id: HotkeyId) => HOTKEY_MAP[id].scope === scope && (!only || id === only);
  const matchesExact = (id: HotkeyId) =>
    isEligible(id) && effectiveBinding(id, overrides) === binding;
  const fallbacks = defaultBindingFallbacks(e);
  if (fallbacks.length === 0 || isTypingTarget(e)) return matchesExact;

  // An active local shortcut also takes precedence over a global fallback.
  const exactMatchExists = HOTKEYS.some(
    (def) =>
      effectiveBinding(def.id, overrides) === binding &&
      (isEligible(def.id) || (scope === "Global" && isActiveLocalHotkeyScope(e, def.scope))),
  );
  if (exactMatchExists) return matchesExact;

  return (id) => {
    if (!isEligible(id) || bindingOverride(id, overrides) !== undefined) return false;
    const binding = effectiveBinding(id, overrides);
    return !!binding && fallbacks.includes(binding);
  };
}

export function findHotkeyMatch(
  e: KeyboardEvent,
  overrides: Record<string, string>,
  scope: HotkeyScope,
): HotkeyId | null {
  const matches = createHotkeyMatcher(e, overrides, scope);
  return HOTKEYS.find(({ id }) => matches(id))?.id ?? null;
}
