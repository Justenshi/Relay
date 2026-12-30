<div align="center">
  <img src="screenshots/relay-icon.png" width="72" alt="Relay">
  <h1>Relay for Windows</h1>
  <p>Watch Twitch, YouTube and TikTok LIVE side by side. Keep chat open and choose which streams you hear.</p>
  <p><a href="https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe"><strong>Download Relay for Windows x64 ↓</strong></a> &nbsp; · &nbsp; <a href="https://github.com/Justenshi/Relay/releases/tag/v1.7.0">What’s new in 1.7.0</a> &nbsp; · &nbsp; <a href="#quick-start">Quick start</a></p>
</div>

![Relay Watch room with four streams, playback controls and the chat panel](screenshots/room-170.jpg)

[Arrange streams](#arrange-streams) · [Twitch](#twitch) · [YouTube](#youtube) · [TikTok](#tiktok) · [Audio](#audio) · [Appearance](#appearance) · [Help](#help)

## Quick start

1. [Download RelaySetup.exe](https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe) and run it on Windows x64. No GitHub account is required.
2. Enter a Twitch channel or paste a YouTube video link in the top bar. You can also browse **Discover** or **Following** and select **+**.
3. Open **Watch room**. Use the speaker on each tile to choose what you hear. Open the chat bubble to switch conversations.

**Already using Relay?** Open **Settings → Updates** to review the changes and check for a signed update. You can also close Relay and run the latest installer.

## Arrange streams

| Choose a layout | Preview a move |
| --- | --- |
| ![Open layout menu](screenshots/layout-170.jpg) | ![A floating preview over the destination stream](screenshots/drag-170.jpg) |
| Use **Auto** to fit the room or pick a column count. Scroll for extra rows. | Drag a stream by its name. The outline shows the destination. Release to swap or press **Esc** to cancel. |

- **Free layout** lets you place and resize tiles. Hold **Shift** while dragging for free placement. Use **Ctrl+Z** to undo.
- Open a tile’s **…** menu to lock its size or pin a primary stream. Choose **Restore grid** to return to columns.
- **Pop-out** keeps a stream above other windows. Hold **Ctrl** and drag to move it. Release **Ctrl** to click through to the app underneath.

## Twitch

![Following with filters, saved channels and automatic additions](screenshots/following-170.jpg)

Sign in to see **Following**. The star saves a channel, **+** adds it now, and the lightning bolt adds it when it goes live. Find those channels under **Auto-add**.

Open **Rewards → Drops** for the Drops assistant. It prioritizes saved campaigns and estimates when to start watching from zero. Check **My Drops** for progress when Twitch provides it. Twitch determines eligibility and claims.

## YouTube

![YouTube Home with featured videos and the watch room controls](screenshots/youtube-170.jpg)

Hover for a preview. Select the thumbnail to play on the page or **+** to add the video to your room. Regular videos start paused there. Use **Watch more** for related videos and the YouTube tab in chat for comments.

Connect your account to browse subscriptions, channels and playlists. **Shorts** has its own scrolling feed and volume control.

![YouTube Shorts navigation and volume](screenshots/shorts-170.png)

## TikTok

![TikTok feed navigation](screenshots/tiktok-feed-170.png)

Scroll **For You** or **Following** with TikTok’s own comments. The room mutes while you browse. Regular clips stay in the feed. When Relay recognizes a LIVE broadcast, you can add it to the room.

![TikTok LIVE controls](screenshots/tiktok-live-170.png)

## Audio

Open the speaker beside the playback controls to adjust Relay’s volume and the mix between streams. Use **Mute all** for a quick break.

<details>
<summary>See the audio mixer</summary>

![Audio mixer with individual stream sliders](screenshots/audio-170.jpg)

</details>

## Appearance

| Motion and lighting | Colors and wallpaper |
| --- | --- |
| ![Appearance settings](screenshots/appearance-170.jpg) | ![Accent, tint and background controls](screenshots/colors-170.jpg) |
| Choose **Off**, **Reduced**, **Balanced** or **Cinematic** motion. Ambient lighting uses an available stream preview. | Choose **Match accent**, a solid color, a gradient or a wallpaper. Changing themes preserves custom choices. |

Select **Use theme accent** to follow the theme again. Choose **Background → Theme** to restore its background. OLED Black hides wallpaper.

Under **Settings → Performance**, adaptive performance simplifies effects under load. Eco mode can unload players outside the visible area.

## Help

If playback stalls, check the player for a sign-in prompt and try **Play all**. For account features, sign in to the corresponding platform and refresh the list.

[Report a bug](https://github.com/Justenshi/Relay/issues/new/choose) with your Relay version, Windows version and steps to reproduce it. Remove personal details from screenshots. Never include sign-in codes, tokens or cookies.

[Build from source](src/BUILD.md) · [Release history](https://github.com/Justenshi/Relay/releases) · [Patch notes](src/Patch.txt)

*Screenshots show Relay 1.7.0 with sample channels and simulated playback. Relay is independent of Twitch, YouTube and TikTok.*
