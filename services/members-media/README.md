# Members media on the Camelot hub

Full-length set list videos are **never** committed to this repository (it is public) or put in `public/`.
They live in a private folder on the hub. The site streams them only to people signed in with an access code.

```
phone ──cookie──▶ /api/members/media/<file> (Vercel: checks the member cookie, allow-listed names)
                      └──Bearer token──▶ https://<hub>/ovr-members/<file> (nginx, private folder)
```

## One-time setup

1. On the hub: `sudo mkdir -p /srv/ovr-members && sudo chown $USER /srv/ovr-members`
2. Copy the ten set list files into it (names must match `src/data/setlist.ts`):
   `01-jingle-bell-rock.mp4/.mp3`, `02-mr-grinch.*`, `03-rudolph.*`, `04-whats-this.*`, `05-every-star-getting-closer.*`
   e.g. `scp setlist/* you@hub:/srv/ovr-members/`
3. `openssl rand -hex 32` → put it in `nginx-members-media.conf`, add that block to the hub's HTTPS server, reload nginx.
4. Check from your computer: `curl -I https://<hub>/ovr-members/02-mr-grinch.mp4` must return **404**, and with
   `-H "Authorization: Bearer <token>"` must return **200**.
5. In Vercel → Project → Settings → Environment Variables (Production), add:
   - `MEMBERS_ACCESS_CODES` — the code(s) you share, separated by commas, at least 6 characters each
   - `MEMBERS_SESSION_SECRET` — `openssl rand -hex 32`
   - `MEMBERS_MEDIA_URL` — `https://<hub>/ovr-members`
   - `MEMBERS_MEDIA_TOKEN` — the token from step 3
   Then redeploy.

## Sharing and revoking

Give people the link `https://one-vizion-records-omega.vercel.app/app` and a code. To cut someone off, remove or change
their code in `MEMBERS_ACCESS_CODES` and redeploy: everyone signed in with that code is signed out.
Give each group its own code so you can revoke one group without affecting the others.

## Encoding new songs for phones

Video only, 540p H.264, plus a separate 128k MP3 for the audio and beat analysis:

```sh
ffmpeg -i in.mp4 -an -vf scale=-2:540 -c:v libx264 -preset veryfast -crf 30 -maxrate 900k -bufsize 1800k -movflags +faststart out.mp4
ffmpeg -i in.mp4 -vn -c:a libmp3lame -b:a 128k out.mp3
```
