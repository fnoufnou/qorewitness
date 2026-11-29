# Install QoreWitness on a Linux computer

Beta on the QoreChain test network (qorechain-diana), which can be reset. No money is collected. Test tokens have no value.

This guide takes you from a new camera to "Sealing started" in about one hour. You paste one line in a terminal. Everything else happens in your browser: a password, your camera, and one progress bar.

## What you need

| Part | Advice |
|---|---|
| Camera | Any camera with an RTSP stream (most wired ONVIF cameras). See `docs/CAMERAS.md`. Our example: TP-Link Tapo C210. |
| QoreWitness computer | Raspberry Pi 5 (4 GB) with Raspberry Pi OS Lite (64-bit). Any 64-bit Debian or Ubuntu machine with Docker also works, for example a mini PC or a Proxmox VM. |
| Storage | 128 GB or more. A USB SSD lasts longer than an SD card. High quality video likely needs 15 to 20 GB a day (to be measured). |
| Network | Camera and computer on the same home network. The computer needs internet access. |
| Phone or laptop | For the setup in the browser, on the same home network |

Your QoreWitness computer must stay on. When it is off, it records nothing and seals nothing.

## Step 1. Switch on the video stream of your camera

QoreWitness reads the video from your camera over your home network (RTSP). Most wired cameras can do this. Battery and cloud-only cameras cannot. See `docs/CAMERAS.md` for the brands, their settings and how to check your camera with VLC.

1. Find the camera account: the name and password that let a recorder read the video. For most brands (Reolink, Hikvision, Annke, Dahua, Amcrest, Axis) it is the camera's own login. Tapo cameras need a separate camera account (example below). UniFi Protect gives a link instead.
2. Check that RTSP is switched on, where the brand has a switch (for example newer Reolink firmware).
3. Optional: note the camera's address (IP) from its app or your router. The setup also searches your network for it.

Example, TP-Link Tapo: open the Tapo app and tap your camera. Tap the gear, then **Advanced Settings** > **Camera Account**, and agree to the notice. Make a name and a password of 6 to 32 letters and digits (special characters can stop the stream). Use a new password, not the one of your TP-Link account. Tapo Care (cloud), the microSD card and a recorder such as QoreWitness: only two of the three work at the same time.

Recommended:
- In your router, give the camera a fixed IP address (often called "DHCP reservation"). If the address changes, QoreWitness loses the camera.
- Point the camera at your own property. See "Privacy" below.

## Step 2. Prepare the computer

Raspberry Pi:

1. Install Raspberry Pi Imager on your computer.
2. Choose **Raspberry Pi OS Lite (64-bit)**.
3. In the settings of the Imager: host name `qorewitness`, a user name and password, your Wi-Fi (or use a cable), and **Enable SSH**.
4. Write the card, put it in the Pi and start it. Wait two minutes.

Debian or Ubuntu: any 64-bit install with internet access and a user with `sudo`.

## Step 3. Paste one line on your own computer

Open a terminal on your laptop:
- **Mac:** press Cmd and Space, type `Terminal`, press Enter.
- **Windows:** press the Windows key, type `PowerShell`, press Enter.

Find the IP address of your Pi in your router app.

Paste this line. Replace `USER` with your Pi user name and `IP-ADDRESS` with its IP address. Press Enter.

```bash
ssh -t USER@IP-ADDRESS "curl -fsSL https://raw.githubusercontent.com/fnoufnou/qorewitness/v0.6.0-beta.11/install.sh | bash -s -- --yes"
```

What you will see:
- The first time, a question if you trust the computer. Type `yes` and press Enter.
- Your Pi password (from the Imager). You do not see the letters while you type.
- A few minutes of text. The installer installs Docker when it is missing, downloads QoreWitness and starts it.
- At the end, in large text: the address of your QoreWitness computer and a pairing code.

```
      http://192.168.1.30:8080
      Pairing code:  123 456
```

Do not share the code. Anyone with it can set up QoreWitness until you choose a password.

Already on the computer itself (keyboard and screen, or an SSH session)? Paste the part between the quotes: `curl -fsSL https://raw.githubusercontent.com/fnoufnou/qorewitness/v0.6.0-beta.11/install.sh | bash -s -- --yes`.

You can run the line again at any time. It keeps your camera, keys, account and video.

<details><summary>Options for experts</summary>

| Option | Use |
|---|---|
| `--yes` | Accept the defaults without questions. Without it, the installer asks before it installs Docker (Enter means yes). |
| `--local-only` | The dashboard opens on that computer itself only (127.0.0.1) |
| `--new-password` | You forgot the dashboard password. Shows a new pairing code. Camera, keys and account stay. |
| `--terminal` | The older setup with questions in the terminal, no browser |
| `--build` | Build the image from source (slow on a Pi) |
| `QW_VERSION=...` | Install another published version |

</details>

## Step 4. Set up in the browser

Open the address on your phone or laptop and type the pairing code. Or click the long link that the installer showed under the code.

1. **Password.** Choose a password for your dashboard (10 characters or more).
2. **Camera.** QoreWitness searches your network and lists the cameras it finds. Pick yours (or type its address), choose the brand, and type the name and password of the camera account from step 1. For "Other camera" or UniFi Protect, paste the full rtsp:// link. Tick "My camera films my own property". Press **Test camera**.
3. **Is this your camera?** Within 15 seconds you see a picture from your camera. Press **Yes, this is my camera**.
4. **Connecting your camera.** One progress bar runs by itself. It takes 2 to 5 minutes. You can close the page.
5. **Sealing started.** The page shows the address of your dashboard. Bookmark it, or add it to your home screen. The first seal comes in about 10 to 15 minutes.

Free beta: we cover the network fees. You do nothing. The beta has a limited number of places. If it is full, the progress bar says so and offers **Use my own wallet**.

QoreWitness keeps its keys in the qorewitness folder. Back up that folder once.

<details><summary>Advanced: use my own wallet (Self-managed)</summary>

On the camera screen, open **Advanced** and tick **Use my own wallet**. During the progress bar, the page shows your account address. Claim test QOR for it at the QoreChain dashboard (Faucet). You need at least 2 test QOR to start. One camera uses about 7 test QOR a day, so claim again every few days. The dashboard turns orange when the fees run low.

</details>

## Daily use

Keep using your camera's own app for live view and alerts. QoreWitness works in the background.

Open your dashboard once in a while. It shows one line in a colour and one thing to do:

| Colour | Example | What to do |
|---|---|---|
| Green | Sealing OK. Last seal 4 minutes ago. | Nothing |
| Orange | Waiting for the first seal. | Nothing. It arrives within about 15 minutes of the setup. |
| Orange | Fees are running low. Sealing pauses in about 2 days. | Self-managed: add test tokens (the address is under Details). |
| Orange | The free beta paused its fee top-ups. Your fees last about 1 day. | Nothing now. Sealing goes on with the fees you have. |
| Orange | The disk is almost full: 40 GB free. | Nothing urgent: QoreWitness deletes the oldest video first. Connect a bigger disk to keep more. |
| Red | No video from the camera for 12 minutes. | Check the power and Wi-Fi of the camera. |
| Red | Recording stopped 20 minutes ago. The camera is on, but sends no video. | Restart the computer that runs QoreWitness. If this stays, check the camera account in the camera app. |
| Red | Sealing stopped 40 minutes ago. | Check the internet connection of your QoreWitness computer. Restart it if this stays. |
| Red | Sealing paused 40 minutes ago: the fees ran out. | Self-managed: add test tokens. Free beta: we top up the fees. If this stays for a day, the beta service may be paused. |
| Red | Sealing paused: the free beta is paused (or: today's free beta limit is reached). | Nothing. The camera keeps recording. QoreWitness seals the waiting video when fees come back. |
| Red | Some video from about 3 hours ago could not be sealed. | Make sure QoreWitness runs on one computer only for this camera. The line goes away after a day. |
| Red | The test network was reset. Your earlier seals can no longer be checked. | Download the evidence files you need now. Their video is still on this computer. |

Video older than about 2 weeks (QoreWitness proposes the days from its free disk) is deleted. Download what you need before then.

### Prove a video

The dashboard lists the latest seals in your own time, for example "Sat 21 Nov, 22:46 to 22:56". Press **Download** next to the time you need. You get one file (ZIP) with the original video of those 10 minutes and its proof. Another time: open **Pick another time** under the list (up to 60 minutes).

Give the file to the receiver, for example an insurer. They open https://qorewitness.fnoufnou.com/verifier.html press **Choose files** and pick the evidence file, or drop it on the page. They see one result: green "Original" with the recording date and time, or red "Changed after sealing". Nobody needs to trust you or us.

Technical facts (block numbers, the registry, the keys) are under **Details** on the dashboard.

## Update

```bash
cd ~/qorewitness
# set the new version in .env, for example QW_VERSION=0.6.0-beta.11
docker compose pull && docker compose up -d
```

The image version is pinned on purpose. QoreWitness never updates itself.

## Something went wrong

| Message | Cause and fix |
|---|---|
| The camera refused the name or password. | Check the camera account in the camera's app. Tapo: make the Camera Account again with letters and digits only. |
| No camera answered at this address. | Wrong address, or the camera is off or out of Wi-Fi range. Check the address in the camera's app or your router. |
| The camera is busy. | Many cameras send only a few streams at once (the Tapo C210: two). Close the live view in the camera's app and test again. |
| The camera sends no picture. | Switch on RTSP in the camera's app. Tapo: Tapo Care, microSD and a recorder, only two of three work. Turn one off. |
| The camera sends a video format that QoreWitness cannot record yet. | Choose H.264 or H.265 in the camera's settings. |
| The camera answered, but it has no video at this link. | Check the brand, or check the link with VLC (`docs/CAMERAS.md`) and pick Other camera. |
| Unknown host name. | Open QoreWitness by its IP address, as the installer showed. For your own name, set `QW_UI_HOSTNAME` in `~/qorewitness/.env`. |
| The page does not open at all. | Your QoreWitness computer and your phone must be on the same network. Guest Wi-Fi often blocks this. Run the line again to see the address. |
| `Connection refused` or `timed out` (step 3) | Check the IP address in your router app and that SSH is on (Imager setting **Enable SSH**). |
| `Permission denied` (step 3) | Wrong user name or Pi password. Use the ones you set in the Imager. |

Logs: `cd ~/qorewitness && docker compose logs --tail 50 recorder agent ui`. Camera passwords are masked in the logs.

## What is on your QoreWitness computer

| File in `~/qorewitness/data` | Holds | Mode |
|---|---|---|
| `camera.env` | camera name, stream address with the camera password, retention (`QW_RETENTION_DAYS`), sound (`QW_AUDIO=1` keeps the camera's sound, `0` picture only) | 600 |
| `qorewitness.env` | the recovery phrase of the test account | 600 |
| `keys/<camera>.key` | the camera key (ML-DSA-87) | 600 |
| `ui/auth.json` | a hash of the dashboard password and the session key | 600 |
| `account.json` | public facts: addresses, camera id, plan | 644 |
| `<camera>/segments`, `<camera>/receipts` | video clips and receipts | |

Back up the `data` folder (at least `qorewitness.env` and `keys`). Anyone with these files or with the computer can use your test account. QoreWitness never asks for them.

Security notes:
- The setup and the dashboard use plain HTTP on your home network. Someone on the same Wi-Fi could read the dashboard password. Use a home network you trust.
- Never forward port 8080 on your router. QoreWitness refuses requests from public addresses and unknown host names, but it is made for the home network only.
- Your QoreWitness computer holds the recovery phrase of the test account. A stolen computer gives access to that test account.

## Privacy

If the camera films the street or a neighbour's property, privacy law (GDPR) likely applies to you as the owner. Point the camera at your own property, put up a sign, and read the guidance of your data protection authority (in the Netherlands: Autoriteit Persoonsgegevens). Your video stays on your QoreWitness computer. Only fingerprints (hashes) and times go on chain, and these cannot be deleted.

## Remove QoreWitness

```bash
cd ~/qorewitness && docker compose down
```

Then delete `~/qorewitness` when you no longer need the video, the receipts or the keys.

## Tapo C210 reference

| Fact | Value |
|---|---|
| Stream, high quality | `rtsp://USER:PASS@CAMERA_IP:554/stream1` |
| Stream, standard quality | `rtsp://USER:PASS@CAMERA_IP:554/stream2` |
| ONVIF port | 2020 |
| Camera account | Tapo app > camera > gear > Advanced Settings > Camera Account. 6 to 32 characters. |
| Streams at once | Two. The Tapo app live view counts as one. |
| Storage rule | Tapo Care, microSD and NVR (recorder): two of three at a time |
| Codec and size | Likely H.264. Size and bit rate differ per hardware version. To be confirmed with a real camera. |

Sources: TP-Link FAQ 2680 and 4465. QoreWitness builds the address for you and encodes special characters. With a full stream address ("Another camera brand" in the setup) you can try other cameras. See `docs/CAMERAS.md` for community notes.

## Advanced: stream types, the dashboard port and retention

Stream types (`QW_STREAM_URL` in `data/camera.env`):

| URL | Use |
|---|---|
| `rtsp://` `rtsps://` | Most home cameras. QoreWitness pulls the stream. |
| `rtmp://` `rtmps://` | Pull from an RTMP server or camera. |
| `http://` `https://` | Pull an HLS (`.m3u8`) or HTTP-FLV stream. |
| `rtmp://0.0.0.0:1935/live/<secret>` with `QW_STREAM_LISTEN=1` | The camera or an app pushes to this machine. Open port 1935 in `docker-compose.yml`, on the camera network only. Anyone who reaches the port and knows the path can push video. |

The `ui` service serves the browser setup and the dashboard on one port. Before setup it needs the pairing code. After setup it needs the dashboard password. It shows the health of QoreWitness in plain words (green, orange, red) with one action per problem, the latest seals with explorer links, and receipt downloads.
- Port: `QW_UI_BIND` in `~/qorewitness/.env`. The installer sets `0.0.0.0:8080` on a home network and `127.0.0.1:8080` on a host with a public IP. Never forward this port on your router.
- Checks: Host allowlist (private IPs, `localhost`, `*.local`, `QW_UI_HOSTNAME`), same-origin POST with a CSRF token, private clients only, scrypt password, signed sessions.
- During setup the `ui` writes secrets to `/data` (camera password in `camera.env`, recovery phrase in `qorewitness.env`, camera key), all with mode 600. Its process never loads the recovery phrase into its environment, and it reads the phrase from the file only for the setup steps that sign. After `setup.done` the process locks itself and no longer reads `qorewitness.env` or `keys/`.

`recorder` and `agent` run in supervise mode: they wait for `data/setup.done`, read `data/camera.env` themselves and restart when it changes. Camera passwords are masked in all logs.

The `retention` service deletes segments older than `QW_RETENTION_DAYS` (default 14). Receipts stay. Use Save evidence on the dashboard for the clips you need first.
