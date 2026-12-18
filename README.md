# Relay

**Twitch multiview for Windows** · Private release channel

Watch several channels in one room, move the action you care about to the foreground, and keep chat beside it.

[**Download RelaySetup.exe**](https://github.com/Justenshi/Relay/releases/latest/download/RelaySetup.exe)　·　[Release notes](https://github.com/Justenshi/Relay/releases/latest)　·　[Report an issue](https://github.com/Justenshi/Relay/issues)

![Relay watch room with channel search, playback controls and the Rewards sidebar](relay-home.png)

## Your first watch room

1. **Install Relay.** Close any running copy and run the installer. You’ll need 64-bit Windows, Edge WebView2 Runtime and .NET Framework 4.8. The installer is unsigned. Check its SHA-256 against the release notes before running it.
2. **Add channels.** Enter a name or Twitch link and press **+**. In Discover, add several channels before returning to Watch room. Streams start muted.
3. **Choose your audio.** Hover near the bottom of a stream and select **Listen only to this channel**. Its chat opens alongside the room.
4. **Arrange the room.** Drag a video to reorder it. Resize from a lower corner to enter Free layout. Double-click the corner to restore the grid.

## Find rewards and notifications

| Control | What it opens |
| --- | --- |
| Inbox beside Stop all | My Drops, with Twitch progress and claim controls |
| Bell beside Settings | Twitch notifications. Select the inbox in the Twitch header if the menu stays closed. |
| Gift beside Chat | Rewards, including campaigns and badges you can pin |
| Connect Twitch | Read-only access to followed channels |

Use your own Twitch account. Twitch may ask you to sign in separately for chat and inventory. Choose **Back to Relay** to return to the room.

## Set up alerts

In **Settings → Playback**, enable followed channels or favorites and choose **Test notification**. In **Rewards**, choose whether Relay should announce new campaigns and badges. Keep Relay running to receive alerts. Personal Twitch messages are available through the bell.

![Playback preferences with live alerts and the Test notification button](relay-settings.png)

## Troubleshooting

- **A stream stays paused.** Try Play all. Check the tile for a Twitch sign-in or audience prompt. Offline channels cannot start.
- **No Windows banner.** Check Do Not Disturb and Windows notification settings. The first check establishes which channels are already live.
- **Updating Relay.** Close Relay and run the latest installer. Your room and preferences stay on this PC.

Please keep the installer within the invited group. When reporting bugs, include the Relay version and steps to reproduce. Remove personal details and sign-in codes from screenshots.
