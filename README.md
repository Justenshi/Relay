<div align="center">
  <img src="screenshots/relay-icon.png" width="84" alt="Relay">
  <h1>Relay for Windows</h1>
  <p>Watch Twitch, YouTube and TikTok LIVE side by side. Choose what you hear and keep chat within reach.</p>
  <p><a href="https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe"><strong>Download Relay for Windows x64 ↓</strong></a> &nbsp; · &nbsp; <a href="https://github.com/Justenshi/Relay/releases/latest">Release notes</a> &nbsp; · &nbsp; <a href="https://github.com/Justenshi/Relay/issues">Report a bug</a></p>
</div>

![Relay watch room with two Twitch streams and two YouTube videos arranged in a grid](screenshots/room-151.jpg)

*Relay 1.5.1 on Windows. The screenshots use generated video stills and sample channels and comments to illustrate the controls.*

[Quick start](#quick-start) · [Twitch](#twitch) · [YouTube](#youtube) · [TikTok](#tiktok) · [Room controls](#room-controls) · [Help](#help)

## Quick start

1. **Install Relay.** Download [RelaySetup.exe](https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe) and launch Relay from Start. You’ll need 64-bit Windows, Edge WebView2 Runtime and .NET Framework 4.8. The installer is unsigned. Check its SHA-256 against the [release notes](https://github.com/Justenshi/Relay/releases/latest) before running it.
2. **Add your first stream.** Paste a Twitch channel or YouTube video link in the top bar and press **+**. Add another to split the room.
3. **Choose the audio.** New players start muted. Hover near the bottom of a tile and select **Listen only to this channel**. The other tiles stay muted while you watch.
4. **Save your lineup.** Click the layers icon, name the room preset and save it. Reopen the preset to restore the channels and layout together.

Already installed? Open **Settings → Updates → Check now** to review the patch notes and update without a GitHub account.

## Twitch

![Twitch channel picker beside the watch room with citywalks selected](screenshots/twitch-151.jpg)

**Find streams.** Open **Discover** to browse games and live channels. Press **+** on several channels without leaving the directory, then return to **Watch room**. Connect Twitch to see your **Following** list. The heart opens **For You**.

**Switch conversations.** Open **Chat → Twitch** and choose a channel. Listening to one Twitch stream opens its chat automatically. You can then change chats without changing the audio. Move the sidebar to either side with the top-bar switch.

| Control | What you can do |
| --- | --- |
| Gift · Rewards | Browse free badges, Drops and subscriber badges. Star a campaign, check its deadline and find streams for its game. |
| Inbox · My Drops | Check progress and claim available rewards. Twitch determines eligibility and watch credit. |
| Bell · Notifications | Check unread activity. In **Settings → Playback**, enable live alerts for follows or favorites while Relay is running. |

Twitch may ask for a separate sign-in for chat or inventory. Connecting your follows gives Relay read-only access to that list.

## YouTube

![YouTube in Relay with Home, Subscriptions, Channels, Playlists, Continue watching and Queue above video cards](screenshots/youtube-151.jpg)

Select **YouTube** and use the top search bar. Hover for a muted preview, click the thumbnail to play in place or press **+** to watch in the room. Use the list button to queue another video. **Continue watching** remembers playback positions on this PC.

Connect through **YouTube account**, return to Relay and use **Sync videos**. Subscriptions, channels and playlists depend on the session available to Relay. Choose **Live** to find broadcasts and add them to the room.

### Shorts

![Shorts navigation with mute and a separate volume slider](screenshots/shorts-151.jpg)

Choose **YouTube → Shorts** and scroll up or down. Shorts stays in its own feed and remembers its volume separately.

<details>
<summary><strong>Read comments or follow a YouTube live chat</strong></summary>

Open **Chat → YouTube** or select the speech bubble on a video. Pick a title to switch conversations. Search the loaded comments, expand replies or click a timestamp to jump to that moment. Live broadcasts use live chat when available.

<img src="screenshots/comments-151.jpg" width="330" alt="YouTube video picker, comment search and timestamp links">

</details>

## TikTok

![TikTok For You with a sample vertical broadcast, Add to room button and LIVE volume slider](screenshots/tiktok-151.jpg)

- **For You and Following** let you scroll through clips. Use **Sign in** for your personalized feed. Switch tabs and return to the same feed during your session. **Refresh** reloads it.
- **LIVE** opens broadcasts. When Relay identifies the creator, choose **+ Add @creator to room**. Ordinary clips stay in the feed.
- **Sound and chat** stay with TikTok. Use the original controls for clips. Detected LIVE broadcasts get a separate volume slider. Read and send messages in TikTok’s built-in chat.

## Room controls

| To do this | Try this |
| --- | --- |
| Arrange streams | Choose **Auto fit** or one to four columns. Drag a picture into an incomplete row and release when the glowing outline reaches the spot you want. **Esc** cancels. |
| Resize a tile | Drag a corner to enter **Free layout**. Nearby tiles adjust. Double-click the resize handle to restore the grid. |
| Focus on one stream | Select the focus icon to enlarge it over the other streams. Press **Esc** to return. |
| Watch over a game | Pop out a Twitch or YouTube player. Normal clicks pass through to the game. Hold **Ctrl** to drag, resize, change opacity or close it. The room unloads its copy and restores it when you close the pop-out. |
| Mix sound | Hover over a speaker to adjust one player. Use **Mute all** or press **M** to silence the room. |
| Take a break | **Pause all** keeps players loaded. **Stop all** unloads them and keeps the lineup. **Play all** restarts the room and clears the active player limit. |
| Check performance | Hover at the bottom of the room for resource usage. Start with **Eco mode** to reduce effects without lowering video quality. |

<details>
<summary><strong>Customize the look and sidebar</strong></summary>

Open **Settings → Appearance** to change the theme, glass effects, ambient glow and motion. Turn on auto-hide to give video more space. Hover over the sidebar edge to find the handle again.

<img src="screenshots/appearance-151.jpg" width="490" alt="Relay appearance settings with Chrome theme, glass controls and reduced motion">

</details>

## Help

<details>
<summary><strong>Playback, sign-in and updates</strong></summary>

- **A video stays paused.** Press **Play all**, then check the player for a sign-in or audience prompt. Some videos restrict embedded playback.
- **Your channels are missing.** Sign in to the relevant service inside Relay. Your browser session may be separate. For YouTube, select **Sync videos** afterward.
- **A pop-out seems stuck.** Hold **Ctrl** while moving the mouse over it to use the controls.
- **An update is missing.** Check the installed Relay app. Preview builds are separate. You can also close Relay and run the [latest installer](https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe).
- **Uninstall.** Use **Windows Settings → Apps → Installed apps**. Local profile data may remain. Sign out before sharing your PC.

</details>

[Report a bug](https://github.com/Justenshi/Relay/issues) with your version and steps to reproduce it. Remove personal details and private messages from screenshots.

[Build guide](src/BUILD.md) · The public source snapshot predates the current Windows installer.

Relay is an independent desktop app and is not affiliated with Twitch, YouTube or TikTok.
