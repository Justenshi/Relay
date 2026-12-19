Relay for Windows 1.3.1

Settings > Updates controls startup checks, background downloads, install on exit and beta releases. Choose Update now to download, verify and restart. Remind me later waits until your next launch. No GitHub login is needed. Relay requests signed version information from the public Relay-Updates repository. Update packages are encrypted for existing installations. Keep your installer within the invited group. For the first upgrade from 1.2 or earlier, close Relay and run RelaySetup.exe once.


Use the inbox icon beside Play all for My Drops. The bell opens a dropdown of Twitch notifications. Select an item and choose View this item in Relay for more detail. Sign in to Twitch there if prompted. If the menu does not open automatically, select the inbox in the Twitch header. Back to Relay returns to your streams. Windows alerts for campaign listings are separate from personal Twitch inbox messages. Manage alerts in Settings under Playback and Rewards.

Close running copies and run RelaySetup.exe to install for the current Windows user. Launch Relay from Start. To update, close Relay and run a newer RelaySetup.exe. Setup updates the same installation. There is no background download service. Uninstall through Windows Settings > Apps > Installed apps. Portable copies are independent and are never removed automatically. The local profile, including preferences and session data, stays in %LOCALAPPDATA%\Relay across updates and removal. Disconnect Twitch and sign out of the web session first if sharing this PC.

Open Relay.exe on 64-bit Windows with Microsoft Edge WebView2 Runtime and .NET Framework 4.8. This unsigned local build uses a borderless native window. Its local service runs only while Relay is open on loopback port 48643. The WebView2 loader is unpacked in the Relay application data directory on first launch.

Enter a channel login or Twitch channel URL, then use + or Enter. Choose a suggestion or browse matching channels inside Relay. The room starts empty and saves channels and preferences locally in WebView2. Sign in only on Twitch. If the embed prompts you to confirm viewing, use the Twitch player. Sign-in, eligibility and progress on embedded streams are not guaranteed. Use the external arrow and open the channel on Twitch if credit matters.

Under each video, the icons control mute, solo, focus, fullscreen, channel/chat links and close. Scroll over the speaker for volume. M toggles room mute, / focuses search and Esc leaves focus when the room has keyboard focus. Eco mode reduces rendering effects and only samples the resource monitor on demand. It keeps your preferred quality. Stop all unloads the room and pauses floating players. Play all clears the player limit and requests playback. Reloaded streams can restart playback or show another ad. More players use more bandwidth, CPU, GPU and memory. Use the Twitch gear menu to lower quality.

Public listings come from https://badges.news/badges/free/ and https://twitchdrops.app/ every ten minutes while open. New matching badge IDs trigger an in-app notice after the first refresh. Both feeds depend on third-party pages and can lag or break. No account inventory is read. Check region, account linking, prerequisites, availability, channel restrictions and individual deadlines on Twitch. A game listing can group multiple campaigns and show an overall watch range. Select a row for details, star it, or hide it. Restore hidden entries in preferences. Drops inventory opens Twitch inside Relay for manual verification and claims. Twitch credits one channel at a time for Drops. See https://help.twitch.tv/s/article/how-to-earn-drops

Build from source
Extract the source into a work folder with a sibling outputs folder. The original distribution.key and Windows release signing key are excluded. For independent local builds create your own random 32-byte distribution.key and replace UpdatePublic.xml and the feed URL with your own before distributing. Run npm ci and then build.ps1 from work in PowerShell with Node.js and the Windows .NET Framework compiler installed. The build downloads the pinned Microsoft WebView2 SDK from NuGet. Run package.ps1 after building for the Windows installer. It downloads the pinned Inno Setup compiler. Run build.ps1 -Verify and then Verify.exe to test the borderless host with an isolated profile, port 48644 and a public Twitch stream. Manrope and Lucide licenses are included.

Chat switches the right sidebar to one Twitch chat at a time. Pick a channel name, fold the channel list or minimize the panel. The gift icon returns to rewards. The Sub badges tab lists paid offers from the active badges page separately. Relay cannot purchase subscriptions. The frosted control bar uses a Twitch thumbnail, which can differ from live video.

Updated settings and monitoring

Relay stores its own profile in %LOCALAPPDATA%\Relay\WebViewData. Previous Edge sessions, channels and preferences are separate and do not migrate automatically. Use Connect Twitch in the header to import follows inside Relay. Some external campaign, chat and authorization links open in separate WebView2 windows.

Open Settings beside the Twitch sign-in button. Changes save locally. The Performance tab controls the active stream limit, preferred video quality, background behavior, monitor and sampling interval. Save power at current quality uses simpler controls and five-second monitor updates while the monitor is open. Setting a player limit or Pause when minimized can unload streams. The other channels remain as previews. Click a preview to prioritize it. Twitch decides which quality levels are available.

Click the footer readings for details. FPS averages Twitch videos reporting playback statistics. The table shows each reporting channel, resolution, frames per second and skipped frames. CPU is the fraction of total processor capacity used by Relay and its WebView2 process tree. RAM is the summed working set in binary units, including shared pages that can be counted more than once. GPU is the busiest Windows GPU engine attributed to the process group. Values may differ from Task Manager. Extra windows in this dedicated profile contribute to the totals. A dash means no sample is available. Monitoring pauses when the window is hidden.

Close Chat or Rewards and move the pointer to the far right edge. Click or drag the handle left to restore the most recent panel. Appearance settings let you disable the handle or animation. The optional search-test.cjs and follow-test.cjs scripts test the directory and simulated account data.

Monochrome theme
Appearance includes controls for wallpaper, RELAY lettering opacity, frosted stream controls and reduced motion. The RELAY lettering is rendered separately over the wallpaper. See Artwork.txt in the source archive for the built-in imagegen prompts.



Icon and controls
The glass Relay icon with a star cutout is built from icon.svg at ten Windows sizes by icon.cjs. Use Previous and Next beside search to focus the previous or next open channel. The grid button restores all channels. Focus centers a stream over a blurred grid and keeps the background players loaded by default. Settings > Appearance > Raised glass buttons switches between flat and raised controls. Twitch owns the controls inside the video and chat frames.


Window controls
At the top right, use the four buttons for room fullscreen, minimize, maximize or restore, and close. Esc exits room fullscreen. Drag the logo or empty space in the header to move Relay. Double-click the draggable area to toggle maximize. Drag the edges or corners to resize. The glass RELAY wordmark opacity can be changed under Appearance.


Edge-to-edge layout
Hover near the bottom of the watch room to reveal the resource monitor and Play all / Stop all controls. Click the chevron in the divider or drag it to the right to close Rewards or Chat. Hover on the right edge to reopen the last sidebar. The motion test uses Node, Playwright, Edge and FFmpeg.

Discover and Following
Hover over the divider to reveal its glow. Click or drag to toggle the sidebar.
Discover lists live streams. Star channels to keep them in Following under Saved on this device. Stars do not change your Twitch follows. Public search sends channel queries to TwitchMetrics and looks up profiles via IVR. Public live listings use TwitchTracker and IVR. Results can lag or omit channels. Enter a known channel URL directly if search misses it.

Choose Connect Twitch > Connect with Twitch > Authorize on Twitch. Approve read-only access to the channels you follow. Each user signs in with their own account. Relay Multiview Desktop includes its public Client ID. No developer console, secret or pasted token is needed. Relay protects authorization using Windows account encryption and attempts to restore and renew it at launch. Twitch can expire sessions and require sign-in again. Disconnect in Relay or revoke access in Twitch Settings > Connections. Video and chat use their own Twitch session.


Using the new controls
For optional manual import select Connect Twitch > Import manually. Use Log in if required, then Following. Scroll through the Twitch page to load your channels before clicking Import. Relay reads channel links displayed on the Following page, replaces the previous local snapshot and uses IVR to check live status. This can miss channels if Twitch changes the page or only loads part of it. Import again to update membership. Use the account menu to remove the list. Signing out of Twitch alone does not remove local data. A heart in the player bar indicates a known follow. The Twitch embed controls its own Follow button and may have a separate sign-in state.

The heart next to Rewards opens For you. Recommendations use categories in the live, saved and followed lists. Select a campaign to browse matching channels when category data is available. Public categories use TwitchMetrics, TwitchTracker and IVR. Open Requirements for conditions and campaign links. Twitch controls eligibility, claims and ads.

Hover over a speaker to change volume. Solo opens the selected chat. Switch chat channels independently afterward. Select the pop-out button for a separate, initially muted, always-on-top player. Drag the video to move it. Close with the top-right X or Esc. Resize from any edge. Hover to reveal the 20–100% opacity slider and return controls. Use windowed or borderless games. Exclusive fullscreen can cover the player. Pop-outs add playback overhead. Windows Snap can use the main header drag area or Win + arrow keys.

Eco is enabled on first update. The optional lower background quality setting is off by default. Keeping more videos loaded can increase memory and GPU use. Relay no longer reloads streams when scrolling or changing focus by default. Twitch may still pause playback or require a user click.


Room presets and playback
Select the layers icon beside Following. Save a name for your channels, order and grid layout. Click a preset to reopen it. The refresh icon overwrites the preset with the current room. Drag a channel name onto another player to rearrange the grid, or focus the name and press Alt + an arrow key.
Settings > Playback > Followed channels going live checks your connected Twitch account every two minutes while Relay runs. Favorite live alerts checks starred channels through IVR separately. The first check establishes the current status. Use Test notification to check Windows banner visibility. Do Not Disturb can silence banners.
Settings > Performance > Lower quality outside focus is optional. When enabled, Relay requests a lower available quality for other channels while one is focused or fullscreen. Twitch Auto can adapt to your network. Keeping quality unchanged with many streams requires more decoding resources.
Play all requests playback from Twitch. The footer distinguishes playing from loaded players. If a play indicator appears after startup, click Play inside the Twitch video. Twitch may require interaction or confirmation for individual channels.

Playback controls and layout
The top bar offers Play all, Pause all and Stop all. Pause keeps the players loaded. Stop releases the main players and pauses floating players. Twitch controls ads and may request a click to start playback.
Each channel bar appears at the lower edge when hovered or focused. Disable Auto-hide stream controls under Settings > Appearance to pin it. The red pulse identifies the single channel selected for audio. Drag its name to see a thumbnail and destination number while the other streams move aside. Escape cancels. The grid picker offers Auto fit and up to four columns where space permits.
The channel menu reports follows from Relay's connected account or local import. The Twitch video has a separate session. The For you panel retrieves profile and category images from Twitch, with public directory fallbacks where available.


Windows and playback update
Play all starts available channels, including players showing Twitch's ordinary Play overlay. Pause all keeps players in place and Stop all releases them. Consent, offline, subscription and age prompts still need your attention. Twitch can change its player controls.
The read-only connection syncs follows. Chat opens Twitch's own chat page in a dedicated sidebar using Relay's shared Twitch web profile. Select the account icon beside the chat name to sign in if prompted and use Back to Relay. If an embedded Follow label disagrees with your account, use the channel menu > Open full Twitch channel to use the first-party Twitch session inside Relay. Disconnecting API access does not sign out the website.
Choose a specific column count to fill the available width and scroll down for more rows. Auto fit tries to keep streams visible together. Drag the video to reorder it. Buttons and sliders remain interactive. Drag any corner to preview sizes and release to apply. Press Escape to cancel, or choose Free layout in the grid menu. In Free layout, hold and drag to reposition. Neighbors shrink or shift as you enlarge a stream. Smaller windows may still require scrolling. Choose Restore grid or double-click a grip to reset. Room presets now save custom sizes and positions.
Right-click the maximize button to choose a display directly. This centers Relay on that monitor and preserves maximized state. Windowed or borderless games work best with floating players.
Discover has Categories and Live channels. Use the genre shortcuts, tag filter, search and sort menus together. The genre groupings are based on category names. Some live viewer counts use public estimates from TwitchTracker. Signed-in streams include Twitch tags and languages. Adding a channel leaves you in Discover or Following until you choose Watch room.

