# <img src="screenshots/relay-icon.png" width="48" alt=""> Relay for Windows

Watch Twitch, YouTube and TikTok LIVE together on Windows. Choose which stream you hear, open chat on either side or float a player over a game.

[**Download RelaySetup.exe**](https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe) · [Release notes](https://github.com/Justenshi/Relay/releases/latest) · [Build from source](src/BUILD.md) · [Report a bug](https://github.com/Justenshi/Relay/issues)

> **Patch 1.5.1** · Snap streams into empty spaces, keep your place on TikTok and control Shorts and TikTok LIVE volume separately. Reopen installed Relay or select **Settings → Updates → Check now**. If you only have Preview, use the Windows installer above.

[First room](#your-first-room) · [Audio and layout](#audio-and-layout) · [Twitch](#twitch-chat-and-rewards) · [YouTube](#youtube) · [TikTok and Shorts](#tiktok-and-shorts) · [Comments](#video-comments) · [Troubleshooting](#troubleshooting)

![Relay watch room with search, playback controls and Rewards](screenshots/relay-home.png)

## Your first room

1. **Install.** Use 64-bit Windows with Edge WebView2 Runtime and .NET Framework 4.8. Close any running copy of Relay. Check the unsigned installer’s SHA-256 against the release notes before running it. Launch Relay from Start.
2. **Add a channel.** Type a Twitch name or paste a channel URL into the top bar and press **+**. New players start muted.
3. **Build a lineup.** Open **Discover**, choose a category and add several live channels. Return to **Watch room** to see them together.
4. **Choose the sound.** Hover near the bottom edge of a player. Pick **Listen only to this channel** to silence the others and open the matching chat. You can switch chats independently afterward.

## Audio and layout

| Goal | How |
| --- | --- |
| Start the room | **Play all** starts the players and clears the active player limit. Some streams require a viewer prompt first. |
| Take a break | **Pause all** keeps the players loaded. **Stop all** unloads them and keeps the lineup. |
| Adjust one player | Hover over its speaker and move the volume slider. Press **M** for room mute. |
| Rearrange | Hold the middle of a picture, move it over another tile and release after the layout preview shifts. Stay clear of player controls. |
| Resize | Drag a corner to enter Free layout. Neighboring tiles share the space. Double-click the resize handle to restore the grid. |
| Focus | Use the focus icon on a player. Press **Esc** to return to the grid. |
| Float a stream | Select picture-in-picture. Hold **Ctrl** to drag, resize or close the pop-out. Normal clicks pass through to your game. Relay unloads the room player while it floats and restores it when you close the window. |
| Save the room | Select the layers icon, name the preset and save it. Updating a preset replaces its previous lineup and layout. |

### Place the last row

Drag a stream into empty space in the last row. The glowing outline previews where the stream will land. Release to place it or press Escape to cancel. A single column uses the full width, so you can reorder vertically.

![Auto fit, column counts and Free layout](screenshots/layout.png)

## Twitch chat and rewards

**Connect Twitch** authorizes read-only access to followed channels. Open **Following** to find who is live. Twitch may ask you to sign in separately for chat or inventory. Use **Back to Relay** to return to your room.

- **Chat** opens the channel list. Select a channel and check its name above the conversation before typing.
- **Heart** opens For You with followed channels, live streams and categories.
- **Gift** opens Rewards. Star a campaign to find it again. Check its viewing requirements and deadline.
- **Inbox** opens My Drops. Use the inventory to confirm your progress and claim available rewards. Opening multiple streams does not guarantee simultaneous credit.
- **Bell** opens notifications. If Twitch shows its full account view, use the inbox in the Twitch header.

In **Settings → Playback**, enable alerts for followed or favorite channels and try **Test notification**. The first check establishes which channels are already live. Keep Relay running for future alerts. Under **Rewards**, choose which campaign announcements you want.

![Playback settings and notification options](screenshots/relay-settings.png)

## YouTube

Select the red **YouTube** icon beside Following. The top search field now searches YouTube. Try a topic such as *nature documentary* and press **Enter**.

![YouTube search with video duration, creator name, plus and queue buttons](screenshots/relay-browse.png)

| Action | Result |
| --- | --- |
| Hover over a thumbnail | A muted preview starts after a short delay. Move away to dismiss it. |
| Click the thumbnail | Play inline and stay on the results page. Use **×** or **Esc** to close the player. |
| Press **+** | Add the full video and enter the watch room. A check mark takes you back to an existing tile. |
| Press the list icon | Queue a video to play when another YouTube video finishes. Open **Queue** to remove an item. |
| Scroll down | Relay asks YouTube for more results. Use **Load more** if needed. |
| Choose **Continue watching** | Resume a saved position from this PC. |

### Build a mixed room

1. Add a Twitch channel, select **YouTube**, then press **+** on a video. You can also paste a YouTube watch link directly into the top bar.
2. Look for purple outlines on Twitch players and red outlines on YouTube players. Move tiles by dragging the picture. Use a corner to change the size.
3. Use the mixer beside **Stop all** for individual levels. **Sync videos** aligns ready YouTube players to the focused video or the first ready video. This matches playback time once, so buffering can cause drift.
4. Use the sidebar switch in the top bar to move chat and rewards to the other side. Relay remembers the choice.

### Connect YouTube

Open **YouTube account**, complete any available Google sign-in inside the account panel and choose **Back to Relay**. Check **Subscriptions**, **Channels** and **Playlists**. These depend on the YouTube session available to Relay. Browser sign-in may not carry over. Premium is shown only when detected. Some accounts or videos restrict embedded playback.

## TikTok and Shorts

Open **TikTok** and choose **For You**, **Following** or **LIVE**. Switch back to the watch room and return to pick up the same feed. **Refresh** starts a fresh page.

![TikTok navigation](screenshots/tiktok-feed.png)

Regular clips use TikTok’s volume control. A separate slider appears when Relay detects a LIVE broadcast. If Relay identifies the creator, **Add to room** brings the stream into your grid. Chat stays inside TikTok.

![TikTok LIVE volume in the For You feed](screenshots/tiktok-live.png)

Choose **YouTube → Shorts** and scroll up or down. Shorts remembers its own volume. Short clips stay in the feed.

![Shorts mute and volume controls](screenshots/shorts-controls.png)

## Video comments

![Video selector and comment search beside two YouTube videos. Discussion text is illustrative.](screenshots/relay-discussion.png)

*The screenshot uses sample comments to protect viewer privacy.*

1. Add a YouTube video and open **Chat → YouTube comments**, or press the speech bubble on the video’s control bar.
2. Pick the video from the dropdown. Twitch chat stays separate. Switch back to **Twitch chat** to return to the selected channel.
3. Use **Load more comments** to fetch another batch. Search filters only what has loaded. Select a thread’s reply button to read available replies.
4. Select a timestamp such as **1:32** to jump to that point in the selected video. Start the player first.
5. Use the circular arrow to refresh. Comments are read-only and depend on what YouTube makes available.

## Troubleshooting

| Symptom | Try this |
| --- | --- |
| No YouTube tab | Update to 1.4.0 or later and open the installed copy of Relay. |
| A player stays paused | Select **Play all**, then check the tile for a sign-in, audience or playback prompt. |
| A tile will not move | Exit focus or fullscreen. With two or more tiles, drag from the center away from buttons and the timeline. |
| Empty comments | Clear the search, check the video selection and refresh. The creator may have disabled comments. |
| High system usage | Enable **Eco mode** first. An active player limit or lower background quality can further reduce load. |
| Missing notifications | Check Windows notification settings and Do Not Disturb, then run **Test notification**. |

To update the published version manually, close Relay and run the latest installer. To uninstall, use **Windows Settings → Apps → Installed apps**. Local profile data can remain on the PC. Sign out before sharing a device.

When [reporting an issue](https://github.com/Justenshi/Relay/issues), include your version, the steps you took and what happened. Remove private messages, sign-in codes and personal details from screenshots.



