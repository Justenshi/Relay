# Build Relay for Windows

Relay uses a C# desktop host and a JavaScript, HTML and CSS interface rendered by Edge WebView2.

## Local build
Open PowerShell at the repository root and run `cd src` before following these steps. This is the Relay 1.6.1 desktop source.

Use Windows x64, .NET Framework 4.8, Edge WebView2 Runtime, Node.js and PowerShell. Use a dedicated checkout with an empty sibling outputs folder.

1. For Twitch account features, register a public desktop client and replace YOUR_TWITCH_PUBLIC_CLIENT_ID in Twitch.cs with its public client ID. Never enter a client secret or a user token.
2. Run **npm ci** in the project folder.
3. Run **./build.ps1** from PowerShell. This downloads the WebView2 SDK and NAudio and creates **../outputs/Relay.exe**.

Source builds have the official update feed disabled and generate an independent local distribution.key. Keep that file out of Git. The XML verification key is public. Production signing credentials and personal sessions are excluded.

