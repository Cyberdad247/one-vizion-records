# Bifrost

The trust gateway between the One Vizion Records site (Vercel) and the ACE Music V1 Flash engine on the Camelot VPS hub.

The ACE Music service has no login and answers only on its own machine. Bifrost runs beside it, is the only public way in, and adds:

| Part | What it does |
|---|---|
| Signed envelopes | Every `/v1` request carries `X-Bifrost-Key`, `X-Bifrost-Ts`, `X-Bifrost-Nonce` and `X-Bifrost-Signature` = hex HMAC-SHA256 of `METHOD\nPATH?QUERY\nTS\nNONCE\nSHA256(body)`. Timestamps older than 5 minutes and reused nonces are refused. |
| Trust lattice | Each check returns `allow < warn < review < block < quarantine`; the worst wins. Five bad signatures in 10 minutes quarantine the key for 15 minutes. A link inside a caption or lyrics marks the song for review. |
| Heimdall | Engine health as a state machine: `BOOT → PROBING → OPEN ⇄ DEGRADED`, `SEALED` after 3 failed probes, `RECOVERING` until 2 good probes, `RAGNAROK` on shutdown. New songs start only in `OPEN` or `RECOVERING`; in `SEALED` new requests get 503. |
| Queue and limits | Bounded priority queue (admins ahead of artists), `BIFROST_MAX_ACTIVE` songs at once, `BIFROST_RATE_PER_HOUR` songs per actor. |
| Provenance ledger | `ledger.jsonl` is a hash chain; each entry hashes the previous one. The head hash is the **Yggdrasil root**, readable at `GET /v1/ledger/root`. `node bifrost.mjs verify` checks the whole chain. Captions are stored as hashes, not text. |
| Publishing | `POST /v1/songs/{id}/publish` copies the finished MP3 (and cover) to `BIFROST_DATA_DIR/public/songs`, served at `/public/songs/…` with range requests, so the site can add it to the catalog. |
| Ragnarok guarantees | On SIGTERM, Heimdall goes to `RAGNAROK`, new requests get 503, jobs are written to `jobs.json` and the ledger is flushed before exit. Running songs keep their engine ids, so polling resumes after a restart. |

## API

| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | none | Heimdall state, queue depth, ledger height |
| `POST /v1/songs` | signed | `{ caption, lyrics?, duration?, seed?, bpm?, keyscale?, language?, actor: { id, role } }` → 202 with the job |
| `GET /v1/songs?limit=20` | signed | Recent jobs |
| `GET /v1/songs/{id}` | signed | Job: state, progress, plan metadata, seconds, error, published URLs |
| `GET /v1/songs/{id}/audio` | signed | MP3 stream (finished, stopped or paused songs) |
| `POST /v1/songs/{id}/stop` | signed | Stop a running song or drop a queued one |
| `POST /v1/songs/{id}/publish` | signed | Make a finished song public |
| `GET /v1/ledger/root` | signed | `{ seq, root, ok }` |
| `GET /public/songs/{file}` | none | Published files |

## Deploy on the Camelot VPS hub

1. **GPU check.** Flash needs about 13 GB of disk and an 8 GB+ GPU (NVIDIA, AMD or Apple). It also runs on CPU, but much more slowly. Run `nvidia-smi` first; if the hub has no GPU, keep this setup and run the engine on a GPU machine instead, pointing `ACE_URL` there through a private tunnel.
2. **Engine.** As a user `ovr`: `curl -fsSL https://github.com/ACE-Music/ACE-Music-V1-Flash/releases/latest/download/install.sh | sh`, then `acemusic download`. Install `deploy/acemusic.service` and enable it. Check with `curl -s http://127.0.0.1:23765/api/info`.
3. **Bifrost.** Copy this folder to `/opt/ovr-bifrost`, create `/var/lib/ovr-bifrost` owned by `ovr`, write `/etc/ovr-bifrost.env` from `.env.example` (`node bifrost.mjs keygen` makes a key), install `deploy/bifrost.service` and enable it.
4. **nginx.** Add `deploy/nginx-bifrost.conf` to the hub's HTTPS server block and reload. `curl https://<hub>/bifrost/health` should show `"heimdall":"OPEN"`.
5. **Site.** In Vercel, set `BIFROST_URL=https://<hub>/bifrost`, `BIFROST_KEY_ID` and `BIFROST_SECRET` to the same key. The admin **Studio** tab then works.

## Develop and test

```bash
npm test                                  # gateway tests against a stand-in engine
PORT=23765 node test/fake-ace.mjs         # stand-in engine for local work
BIFROST_KEYS=site:$(openssl rand -hex 24) BIFROST_DATA_DIR=./data node bifrost.mjs
```

No dependencies; Node 22 or newer.
