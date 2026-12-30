<div align="center">
  <img src="screenshots/relay-icon.png" width="72" alt="Relay">
  <h1>Relay for Windows</h1>
  <p>Watch Twitch, YouTube and TikTok LIVE side by side. Keep chat open and choose which streams you hear.</p>
  <p><a href="https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe"><strong>Download Relay for Windows x64 ↓</strong></a> &nbsp; · &nbsp; <a href="https://github.com/Justenshi/Relay/releases/tag/v1.7.0">What’s new in 1.7.0</a> &nbsp; · &nbsp; <a href="#quick-start">Quick start</a></p>
</div>

![Relay Watch room with four streams, playback controls and the chat panel](screenshots/room-170.jpg)

[Arrange streams](#arrange-streams) · [Pop-out while gaming](#pop-out-while-gaming) · [Twitch](#twitch) · [YouTube](#youtube) · [TikTok](#tiktok) · [Audio](#audio) · [Appearance](#appearance) · [Help](#help)

## Quick start

1. [Download RelaySetup.exe](https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe) and run it on Windows x64. No GitHub account is required.
2. Enter a Twitch channel or paste a YouTube video link in the top bar. You can also browse **Discover** or **Following** and select **+**.
3. Open **Watch room**. Use the speaker on each tile to choose what you hear. Open the chat bubble to switch conversations.

**Already using Relay?** Open **Settings → Updates** to review the changes and check for a signed update. You can also close Relay and run the latest installer.

## Arrange streams

Open the **grid button** beside **Mute all** in the Watch room. It shows **Auto**, the current column count or **Free**. Choose **Auto fit** to let Relay arrange the room as you resize the window.

| Where to find it | Layout settings |
| --- | --- |
| ![Watch room with the grid menu open](screenshots/layout-170.jpg) | ![Auto fit, one to four columns and Free layout](screenshots/columns-menu.png) |

**A column count is greyed out?** Widen Relay or collapse the side panel to make room. The same four streams are shown below. Select any screenshot for a larger view.

| 1 column · Scroll vertically | 2 columns · Four streams in a grid |
| --- | --- |
| ![One wide stream with more below](screenshots/columns-1.jpg) | ![Two rows of two streams](screenshots/columns-2.jpg) |
| **3 columns · One stream on the next row** | **4 columns · One wide row** |
| ![Three streams above a centered fourth stream](screenshots/columns-3.jpg) | ![Four streams side by side](screenshots/columns-4.jpg) |

### Preview a move

| Fixed columns | Free layout |
| --- | --- |
| ![Floating preview over the destination tile](screenshots/drag-170.jpg) | ![Free layout showing placement guides while dragging](screenshots/columns-free.jpg) |
| Drag a stream by its name. Release over another tile to swap them. | Choose **Free layout** to move tiles and resize them from the corners. Hold **Shift** while dragging to bypass snapping. |

Press **Esc** to cancel a drag or **Ctrl+Z** to undo a change. Open a tile’s **…** menu to lock its size or pin a primary stream. Choose **Restore grid** to return to columns.

## Pop-out while gaming

**Release Ctrl to lock the player in place.** Clicks pass through the video to the game or desktop underneath. Hold **Ctrl** again whenever you want to move the window or use its controls.

1. On a Twitch or YouTube tile, select **Pop out**. Look for the two overlapping rectangles highlighted below, just left of fullscreen.

   ![Stream toolbar with the Pop out button highlighted](screenshots/pop-button.png)

2. Hold **Ctrl** and drag the video to a corner away from your game’s map or controls. Drag an edge or corner while holding **Ctrl** to resize it.
3. Keep **Ctrl** held to adjust **Window opacity**. Release it to hide the controls and return to click-through mode.

| While holding Ctrl | In the Watch room |
| --- | --- |
| ![Pop-out showing the Ctrl hint, opacity slider, return arrow and close button](screenshots/pop-ctrl.png) | ![Original tile marked Playing in pop-out](screenshots/pop-room.jpg) |
| Use **↙** to bring Relay forward and return the stream. **×** closes the floating window. | Playback moves to the pop-out so the same stream does not play twice. You can minimize Relay and keep watching. |

### How much of the game stays visible?

| 100% opacity | 55% opacity |
| --- | --- |
| ![Opaque player over a racing game](screenshots/gaming-100.jpg) | ![The track is visible through the translucent player](screenshots/gaming-55.jpg) |
| The video covers the game underneath. | The track shows through the video. Try this as a starting point and adjust between **20% and 100%**. |

Opacity changes what you see. **Ctrl** controls which window receives your clicks, even at 100% opacity. If your game uses Ctrl for crouching, clicks over the player can interact with Relay while you hold that key. If the overlay disappears in exclusive fullscreen, try borderless windowed mode.

*The gaming examples use Relay’s pop-out controls over a simulated game scene.*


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
