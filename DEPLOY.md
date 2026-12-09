# Deploying to a Home Server via GHCR & Tailscale

This project builds a minimal `linux/amd64` `scratch` Docker image (~6.6 MB uncompressed, `GOAMD64=v1` compatible with older x86-64 CPUs such as AMD Athlon II) and publishes it to **GitHub Container Registry (`ghcr.io`)**.

---

## Option 1 — Production Pull from GitHub Container Registry (Recommended)

### 1. Publish the Image via GitHub Actions

1. Push your changes to `main` on GitHub (`https://github.com/ajithjacobgeorge/family`).
2. Wait for the **Build and Publish Docker Image (GHCR)** workflow to finish in the **Actions** tab.
3. By default, a newly created GHCR package is **private**. To pull without logging in on your home server (recommended for this test project):
   - Go to **GitHub → Your Profile → Packages → `family` → Package settings → Change visibility → Public**.
   - *(If you prefer to keep it private, create a Classic PAT with only `read:packages` scope and run `echo "<TOKEN>" | docker login ghcr.io -u ajithjacobgeorge --password-stdin` once on the home server.)*

### 2. Deploy on Your Home Server

Copy [docker-compose.prod.yml](docker-compose.prod.yml) to your home server (only this single file is needed—no source code):

```bash
scp docker-compose.prod.yml <user>@<server-tailscale-hostname>:~/docker-compose.yml
```

SSH into your home server, pull the image, and start the container:

```bash
ssh <user>@<server-tailscale-hostname>
docker compose pull
docker compose up -d
```

Verify it is healthy locally:

```bash
curl http://127.0.0.1:8080/healthz
```

*(Change port with `PORT=3000 docker compose up -d` if 8080 is already in use.)*

---

## Option 2 — Offline / Local Tarball Deployment (No Registry Needed)

If you want to deploy without pushing to GitHub first, generate `release/family-heritage-portal-deploy.tar.gz` with `npm run package` and copy it to your home server:

```bash
scp release/family-heritage-portal-deploy.tar.gz <user>@<server-tailscale-hostname>:~
ssh <user>@<server-tailscale-hostname>
tar -xzf family-heritage-portal-deploy.tar.gz -C ~
cd ~/family-heritage-portal

# Start via Nginx container:
docker compose up -d --build
# Or via Node.js (18+):
# PORT=8080 node serve.mjs
```

---

## Expose & Test via Tailscale

### Private Tailnet Access Only

- Open `http://<server-tailscale-ip>:8080` from any Tailscale device, **or**
- Use Tailscale Serve:
  ```bash
  sudo tailscale serve --bg 8080
  ```

### Public Internet Access Test (Tailscale Funnel)

1. In the **Tailscale Admin Console**, ensure **MagicDNS**, **HTTPS Certificates**, and **Funnel** ACL permissions are enabled.
2. On the home server:
   ```bash
   sudo tailscale funnel --bg 8080
   tailscale funnel status
   ```
3. Open the printed `https://<server-name>.<your-tailnet>.ts.net` URL from a device outside your Tailnet (such as mobile cellular data).
4. Disable public access after testing:
   ```bash
   sudo tailscale funnel reset
   ```

---

## Notes for This Test Project

- **Client-side storage**: All family data lives in each visitor browser's **IndexedDB**, not on the server.
- **No secrets in image**: The container runs a read-only `scratch` static server with `cap_drop: ALL`.
